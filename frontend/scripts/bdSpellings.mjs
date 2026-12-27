// Other names people type for Bangladesh's district towns, by district id
// (src/seo/data/bdDistricts.ts holds the official English and Bangla names).
// Used by build-place-index.mjs for the on-device place search only; no page
// shows them.
//
// Sources, read 2026-12-28: the GeoNames entry of each town (alternate names,
// CC BY 4.0), the address of each district's own government site
// (bangladesh.gov.bd, e.g. jhalakathi.gov.bd), and Wikidata (CC0). Old
// official names (Barisal, Bogra, Chittagong, Comilla, Jessore) changed in
// 2018. GeoNames also lists historic names that mean another place today
// (Islamabad for Chattogram, Jalalabad for Sylhet): never add those.
export const BD_SPELLINGS = {
  bandarban: ['Bardarban'],
  barishal: ['Barisal'],
  bogura: ['Bogra'],
  chapainawabganj: ['Chapai Nawabganj', 'Nawabganj'],
  chattogram: ['Chittagong'],
  'coxs-bazar': ['Coxsbazar'],
  cumilla: ['Comilla'],
  dhaka: ['Dacca'],
  gaibandha: ['Gaibanda'],
  gazipur: ['Joydebpur', 'Jaydebpur'],
  habiganj: ['Hobiganj'],
  jashore: ['Jessore'],
  jhalokati: ['Jhalakathi', 'Jhalakati'],
  jhenaidah: ['Jhenidah', 'Jhenida'],
  joypurhat: ['Joypur Hat', 'Jaipurhat'],
  khagrachhari: ['Khagrachari'],
  kishoreganj: ['Kishorganj'],
  lalmonirhat: ['Lalmanirhat'],
  moulvibazar: ['Moulvi Bazar', 'Maulvibazar', 'Maulvi Bazar', 'Moulavibazar'],
  naogaon: ['Par Naogaon'],
  narsingdi: ['Narsinghdi'],
  natore: ['Nator'],
  netrokona: ['Netrakona'],
  noakhali: ['Maijdee', 'Maijdi'],
  panchagarh: ['Pachagarh'],
  satkhira: ['Shatkhira'],
  shariatpur: ['Palang'],
  sirajganj: ['Serajganj'],
  sunamganj: ['Sonamganj'],
};
