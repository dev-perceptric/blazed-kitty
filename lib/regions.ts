// Stripe gives US, Canadian and Australian states as short codes ("MA"). AliExpress wants the full name
// ("Massachusetts"): its shipping quote fails on the short code, which made every US order fail.
const NAMES: Record<string, Record<string, string>> = {
  US: {
    AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
    DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
    IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
    MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
    NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
    NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
    RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
    VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
    PR: 'Puerto Rico', GU: 'Guam', VI: 'Virgin Islands', AS: 'American Samoa', MP: 'Northern Mariana Islands',
    AA: 'Armed Forces Americas', AE: 'Armed Forces Europe', AP: 'Armed Forces Pacific',
  },
  CA: {
    AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador',
    NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island',
    QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon',
  },
  AU: {
    ACT: 'Australian Capital Territory', NSW: 'New South Wales', NT: 'Northern Territory', QLD: 'Queensland',
    SA: 'South Australia', TAS: 'Tasmania', VIC: 'Victoria', WA: 'Western Australia',
  },
};

/** The full state or province name for a short code, or the value as given when there is no match. */
export function fullStateName(countryCode: string, state: string | null | undefined): string | undefined {
  if (!state) return undefined;
  return NAMES[countryCode.toUpperCase()]?.[state.trim().toUpperCase()] ?? state;
}

// Calling codes for the countries checkout ships to.
const CALLING: Record<string, string> = {
  US: '1', CA: '1', GB: '44', AU: '61', NZ: '64', IE: '353', DE: '49', FR: '33', NL: '31', ES: '34', IT: '39', SE: '46', DK: '45',
};

/**
 * Splits a phone number for AliExpress, which wants the calling code and the rest apart:
 * "+16175550123" in the US gives { phoneCountry: "+1", mobileNo: "6175550123" }.
 */
export function splitPhone(countryCode: string, phone: string | null | undefined) {
  const code = CALLING[countryCode.toUpperCase()] ?? '';
  const digits = (phone ?? '').replace(/\D/g, '');
  const mobileNo = code && (phone ?? '').trim().startsWith('+') && digits.startsWith(code) ? digits.slice(code.length) : digits;
  return { phoneCountry: code ? `+${code}` : '', mobileNo };
}
