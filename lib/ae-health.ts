// Keeps the store in step with AliExpress, where sellers pull listings and sell out without warning.
// - checkAe(): live check at checkout, so nobody pays for something that can't be ordered.
// - sweepTick(): walks the whole AliExpress catalog in the background, one product at a time, and records
//   which listings are gone. GET /api/catalog/dead serves that list, and a daily GitHub job copies it into
//   lib/ae-dead.json and rebuilds the store with those products tagged Out of stock.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ae, AliExpressError } from './aliexpress';
import { ALL_PRODUCTS } from './products';
import BUILT_DEAD from './ae-dead.json';

export interface DeadEntry { slug: string; since: string; reason: string }
interface State { cursor: number; dead: Record<string, DeadEntry>; lastPass?: string }

const file = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), 'data'), 'ae-health.json');
const AE_ITEMS = ALL_PRODUCTS.filter((p) => p.ae);
const slugOf = (id: string) => AE_ITEMS.find((p) => p.ae!.productId === id)?.slug ?? '';

let state: State | null = null;
let lock: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = lock.then(fn, fn);
  lock = run.catch(() => undefined);
  return run;
}

async function load(): Promise<State> {
  if (state) return state;
  try {
    state = JSON.parse(await fs.readFile(file(), 'utf8')) as State;
  } catch {
    state = { cursor: 0, dead: {} };
  }
  // Products already marked sold out in the build stay on the list until a check finds them for sale again.
  for (const id of (BUILT_DEAD as { ids: string[] }).ids) {
    state.dead[id] ??= { slug: slugOf(id), since: new Date().toISOString(), reason: 'marked sold out in build' };
  }
  return state;
}

async function save() {
  if (!state) return;
  try {
    await fs.mkdir(path.dirname(file()), { recursive: true });
    const tmp = file() + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(state));
    await fs.rename(tmp, file());
  } catch (e) {
    console.warn('ae-health: could not save', (e as Error).message);
  }
}

type Sku = { sku_id?: string | number; id?: string; sku_available_stock?: number | string };
type Lookup = { status: 'ok'; skus: Sku[] } | { status: 'gone'; reason: string } | { status: 'unknown'; reason: string };

/** Asks AliExpress whether a product can be bought. "unknown" means the check itself failed (network, sign-in). */
async function lookup(productId: string): Promise<Lookup> {
  try {
    const data = await ae('aliexpress.ds.product.get', {
      product_id: productId, ship_to_country: 'US', target_currency: 'USD', target_language: 'en',
    });
    const r = data?.aliexpress_ds_product_get_response ?? data ?? {};
    const code = String(r.rsp_code ?? '');
    // 605 ITEM_ID_NOT_FOUND = listing removed. 604 All SKU Unsaleable = nothing left to buy.
    if (code === '605' || code === '604') return { status: 'gone', reason: `${code} ${r.rsp_msg ?? ''}`.trim() };
    if (code && code !== '200') return { status: 'unknown', reason: `${code} ${r.rsp_msg ?? ''}`.trim() };
    const list = r.result?.ae_item_sku_info_dtos?.ae_item_sku_info_d_t_o ?? [];
    return { status: 'ok', skus: Array.isArray(list) ? list : [list] };
  } catch (e) {
    return { status: 'unknown', reason: (e as Error).message };
  }
}

async function record(productId: string, found: Lookup) {
  if (found.status === 'unknown') return;
  await serial(async () => {
    const s = await load();
    if (found.status === 'gone' && !s.dead[productId]) {
      s.dead[productId] = { slug: slugOf(productId), since: new Date().toISOString(), reason: found.reason };
      console.log(`ae-health: ${productId} is gone (${found.reason})`);
      await save();
    } else if (found.status === 'ok' && s.dead[productId]) {
      delete s.dead[productId];
      console.log(`ae-health: ${productId} is for sale again`);
      await save();
    }
  });
}

const cache = new Map<string, { at: number; found: Lookup }>();
const CACHE_MS = 10 * 60 * 1000;

/**
 * Live check before checkout. "gone" only when AliExpress clearly says the listing or this exact
 * color and size can't be bought; if the check itself fails, the sale goes ahead.
 */
export async function checkAe(productId: string, skuId: string): Promise<'ok' | 'gone' | 'unknown'> {
  let hit = cache.get(productId);
  if (!hit || Date.now() - hit.at > CACHE_MS) {
    const found = await Promise.race([
      lookup(productId),
      new Promise<Lookup>((r) => setTimeout(() => r({ status: 'unknown', reason: 'timeout' }), 6000)),
    ]);
    hit = { at: Date.now(), found };
    if (found.status !== 'unknown') cache.set(productId, hit);
    record(productId, found).catch(() => undefined);
  }
  const f = hit.found;
  if (f.status !== 'ok') return f.status;
  const sku = f.skus.find((k) => String(k.sku_id ?? k.id ?? '') === skuId);
  if (!sku) return f.skus.length ? 'gone' : 'unknown';
  if (sku.sku_available_stock !== undefined && Number(sku.sku_available_stock) <= 0) return 'gone';
  return 'ok';
}

/** The AliExpress products found gone, for GET /api/catalog/dead. */
export async function deadList() {
  const s = await load();
  return { ids: Object.keys(s.dead).sort(), dead: s.dead, checked: s.cursor, total: AE_ITEMS.length, lastPass: s.lastPass };
}

/** Checks the next product in the catalog. A listing must look gone twice in a row before it's marked sold out. */
export async function sweepTick() {
  if (!AE_ITEMS.length) return;
  const s = await load();
  const p = AE_ITEMS[s.cursor % AE_ITEMS.length];
  const id = p.ae!.productId;
  let found = await lookup(id);
  if (found.status === 'unknown' && /limit|frequency|flow|not connected|token/i.test(found.reason)) {
    throw new AliExpressError(`paused: ${found.reason}`, 'LIMIT');
  }
  if (found.status === 'gone' && !s.dead[id]) {
    await new Promise((r) => setTimeout(r, 60_000));
    found = await lookup(id);
  }
  await record(id, found);
  await serial(async () => {
    s.cursor = (s.cursor + 1) % AE_ITEMS.length;
    if (s.cursor === 0) s.lastPass = new Date().toISOString();
    await save();
  });
}
