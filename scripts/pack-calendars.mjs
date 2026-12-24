// Keep both calendar years available to the mobile app without bundling
// hundreds of megabytes of uncompressed text in every server function.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const output = '.calendar-data';
mkdirSync(output, { recursive: true });
// Keep device URLs stable while showing Diyanet's current place names.
const labels2027 = {
  11121: 'ESSLINGEN AM NECKAR',
  10379: 'HOHENSTEIN',
  10502: 'SENDEN',
  10934: 'DAHLHAUSEN(BOCHUM)',
  10918: 'BENDORF',
  11620: 'XANKANDI',
  12241: 'ESKICUMA(TIRGOVISTE)',
  22197: 'LES MUREAUX',
  14860: 'BERANE (IVANGRAD)',
  14874: 'BIJELO POLJE',
  14880: 'ASTANA',
  15125: 'MİTROVİÇE',
  15124: 'ZHUR',
  17913: 'LIMASOL',
};
const release = JSON.parse(readFileSync('public/vakit-surumu.json', 'utf8'));
const catalog = {};
const groups = new Map();
const entries = readFileSync('scripts/locations.tsv', 'utf8').trimEnd().split('\n');
let published = 0;
let expected = 0;
let previous = 0;
for (const entry of entries) {
  const [id, filename, only] = entry.split('\t');
  if (!only || Number(only) === release.year) expected++;
  const source = join('public/download', filename);
  if (only === '2027' && !existsSync(source)) continue;
  const latest = readFileSync(source);
  const year = Number(latest.toString('utf8', 0, 512).match(/(20\d\d) - OCAK/)?.[1]);
  if (![2026, 2027].includes(year) || (only && Number(only) !== year)) {
    throw new Error(`Takvim yılı geçersiz: ${filename}`);
  }
  if (year === release.year) published++;
  const key = String(Number(id) % 128);
  const has2026 = only !== '2027';
  catalog[filename] = { year, key, has2026, label2027: labels2027[id] };
  if (has2026) previous++;
  if (!groups.has(key)) groups.set(key, {});
  const contents = groups.get(key);
  contents[filename] = { [year]: latest.toString('base64') };
  if (year === 2027 && has2026) {
    const archive = join('archive/2026', filename);
    const bytes = readFileSync(archive);
    if (!bytes.toString('utf8', 0, 512).includes('2026 - OCAK')) throw new Error(`Arşiv yılı yanlış: ${filename}`);
    contents[filename][2026] = bytes.toString('base64');
  }
}
if (published !== release.available || expected !== release.total || previous !== 8505) {
  throw new Error(`Yayın sayısı uyuşmuyor: ${published}/${expected}, 2026: ${previous}`);
}
for (const [key, files] of groups) {
  writeFileSync(join(output, key + '.json.gz'), gzipSync(JSON.stringify(files), { level: 2 }));
}
writeFileSync(join(output, 'catalog.json'), JSON.stringify(catalog));
