// Derives the small, app-side place index used to name a location ON THE
// DEVICE (audit PRIV-03): nearest city for a GPS fix, and offline city search.
// The curated city list (cities.generated.json) reduced to
// [name, countryCode, lat, lng], so the app only loads ~70 KB, and only when
// someone sets a location. Run by `npm run data:cities`; output checked in.
//
// Bangladesh's 64 district towns (src/seo/data/bdDistricts.ts, GeoNames
// coordinates) are all in it, under their official names, with a fifth element
// `{ bn, alt?, town, r?, add? }` (PlaceExtra in src/utils/placeSearch.ts). The
// city list itself is not changed: the public city pages are built from it.
//
// Also writes the Bangla names of saved places (bdPlaceNames.generated.json).
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { BD_DISTRICTS } from '../src/seo/data/bdDistricts.ts';
import { BD_SPELLINGS } from './bdSpellings.mjs';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');
const OUT = join(DATA, 'placeIndex.generated.json');
const NAMES_OUT = join(DATA, 'bdPlaceNames.generated.json');

// Dhaka city reaches 19 km from GeoNames' point in the old town: Uttara, up to
// the river Turag. Every other city keeps the usual metro radius.
const RADIUS_KM = { dhaka: 19 };

const round = (n) => Math.round(n * 1000) / 1000;
const cities = JSON.parse(readFileSync(join(DATA, 'cities.generated.json'), 'utf8'));
const bySlug = new Map(cities.map((c) => [c.slug, c]));

for (const id of Object.keys(BD_SPELLINGS)) {
  if (!BD_DISTRICTS.some((d) => d.id === id)) throw new Error(`Unknown district: ${id}`);
}

const names = {};
const districts = BD_DISTRICTS.map((d) => {
  const known = bySlug.get(d.citySlug);
  const at = known ?? d.hq;
  if (!at) throw new Error(`No coordinates for ${d.id}`);
  names[d.en] = d.bn;
  // Places saved before 2026-12-28 carry the city list's name ("Barisāl").
  if (known) names[known.name] = d.bn;
  const alt = BD_SPELLINGS[d.id];
  const r = RADIUS_KM[d.id];
  const extra = {
    bn: d.bn,
    ...(alt ? { alt } : {}),
    town: 1,
    ...(r ? { r } : {}),
    ...(known ? {} : { add: 1 }),
  };
  return {
    population: at.population,
    row: [d.en, 'BD', round(at.lat), round(at.lng), extra],
  };
});

const hqSlugs = new Set(BD_DISTRICTS.map((d) => d.citySlug));
const others = cities
  .filter((c) => !hqSlugs.has(c.slug))
  .map((c) => ({
    population: c.population,
    row: [c.name, c.countryCode, round(c.lat), round(c.lng)],
  }));

// Largest first, so a search shows the best-known match first. A town whose
// population GeoNames does not give (0) comes last.
const rows = [...districts, ...others]
  .sort((a, b) => b.population - a.population)
  .map((p) => p.row);

writeFileSync(OUT, JSON.stringify(rows) + '\n');
writeFileSync(NAMES_OUT, JSON.stringify(names) + '\n');
process.stdout.write(`Wrote ${rows.length} places to ${OUT}\n`);
