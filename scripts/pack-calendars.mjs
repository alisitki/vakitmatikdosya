// Keep both calendar years available to the mobile app without bundling
// hundreds of megabytes of uncompressed text in every server function.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const output = '.calendar-data';
mkdirSync(output, { recursive: true });
const release = JSON.parse(readFileSync('public/vakit-surumu.json', 'utf8'));
const catalog = {};
const groups = new Map();
const entries = readFileSync('scripts/locations.tsv', 'utf8').trimEnd().split('\n');
let published = 0;
for (const entry of entries) {
  const [id, filename] = entry.split('\t');
  const latest = readFileSync(join('public/download', filename));
  const year = Number(latest.toString('utf8', 0, 512).match(/(20\d\d) - OCAK/)?.[1]);
  if (![2026, 2027].includes(year)) throw new Error(`Takvim yılı okunamadı: ${filename}`);
  if (year === release.year) published++;
  const key = String(Number(id) % 128);
  catalog[filename] = { year, key };
  if (!groups.has(key)) groups.set(key, {});
  const contents = groups.get(key);
  contents[filename] = { [year]: latest.toString('base64') };
  if (year === 2027) {
    const archive = join('archive/2026', filename);
    contents[filename][2026] = readFileSync(archive).toString('base64');
  }
}
if (published !== release.available || entries.length !== release.total) {
  throw new Error(`Yayın sayısı uyuşmuyor: ${published}/${entries.length}`);
}
for (const [key, files] of groups) {
  writeFileSync(join(output, key + '.json.gz'), gzipSync(JSON.stringify(files), { level: 2 }));
}
writeFileSync(join(output, 'catalog.json'), JSON.stringify(catalog));
