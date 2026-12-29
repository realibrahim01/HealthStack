// Rebuilds server/data/usda-foods.json from USDA FoodData Central (FNDDS, public domain).
//   FDC_API_KEY=... node scripts/import-usda.ts            all ~5,400 foods (28 requests)
//   node scripts/import-usda.ts --from <dir>               from saved, possibly truncated, search responses
import fs from 'node:fs';
import path from 'node:path';
import { MICROS } from '../../shared/nutrients.ts';

const MACRO_IDS = { kcal: 1008, protein_g: 1003, carbs_g: 1005, fat_g: 1004 };
const OUT = path.join(import.meta.dirname, '../data/usda-foods.json');

/** Pull every complete object out of the "foods" array, even if the response was cut off. */
function completeFoods(text: string): any[] {
  const foods: any[] = [];
  let i = text.indexOf('"foods":[');
  if (i < 0) return foods;
  let depth = 0, start = 0, str = false;
  for (i += 9; i < text.length; i++) {
    const c = text[i];
    if (str) { if (c === '\\') i++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === '{' && depth++ === 0) start = i;
    else if (c === '}' && --depth === 0) foods.push(JSON.parse(text.slice(start, i + 1)));
    else if (c === ']' && depth === 0) break;
  }
  return foods;
}

function convert(f: any) {
  const by = new Map(f.foodNutrients.map((n: any) => [n.nutrientId, n.value]));
  const row: any = {
    source_id: String(f.fdcId), name: f.description.replace(/, (NFS|NS as to [^,]*)/g, ''), base_amount: 100, base_unit: 'g',
    servings: (f.foodMeasures ?? [])
      .filter((m: any) => m.gramWeight > 0 && !/not specified/i.test(m.disseminationText))
      .slice(0, 4).map((m: any) => ({ name: m.disseminationText, amount: m.gramWeight })),
  };
  for (const [k, id] of Object.entries(MACRO_IDS)) row[k] = by.get(id);
  for (const m of MICROS) row[m.key] = by.get(m.fdc) ?? null;
  return Object.keys(MACRO_IDS).every((k) => Number.isFinite(row[k])) ? row : null;
}

const texts: string[] = [];
const from = process.argv.indexOf('--from');
if (from > 0) {
  const dir = process.argv[from + 1];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) texts.push(fs.readFileSync(path.join(dir, f), 'utf8'));
} else {
  const key = process.env.FDC_API_KEY;
  if (!key) throw new Error('Set FDC_API_KEY (free at https://fdc.nal.usda.gov/api-key-signup)');
  for (let page = 1, pages = 1; page <= pages; page++) {
    const q = new URLSearchParams({ api_key: key, dataType: 'Survey (FNDDS)', pageSize: '200', pageNumber: String(page), query: '*' });
    const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?${q}`);
    if (!res.ok) throw new Error(`USDA API returned ${res.status} on page ${page}`);
    const text = await res.text();
    pages = JSON.parse(text).totalPages;
    texts.push(text);
    console.log(`page ${page}/${pages}`);
  }
}
const rows = new Map(texts.flatMap(completeFoods).map(convert).filter(Boolean).map((r: any) => [r.source_id, r]));
const sorted = [...rows.values()].sort((a: any, b: any) => a.name.localeCompare(b.name));
fs.writeFileSync(OUT, '[\n' + sorted.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(`${sorted.length} foods -> ${OUT}`);
