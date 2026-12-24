import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { calendarYear } from './calendar';

interface Place {
    name: string;
    value: string;
    leaf?: boolean;
}

interface Entry {
    year: number;
    key: string;
    has2026: boolean;
    label2027?: string;
}

const collator = new Intl.Collator('tr-TR', { sensitivity: 'base', numeric: true });
// Only change display names. Legacy clients use the original keys in download URLs.
const names2027 = new Map([
    ['EKVATOR', 'EKVADOR'],
    ['ETYOPYA', 'ETIYOPYA'],
    ['KANADA/ONTORIO', 'ONTARIO'],
]);
const decompress = promisify(gunzip);
const catalog: Promise<Record<string, Entry>> = readFile(
    path.join(process.cwd(), '.calendar-data/catalog.json'), 'utf8'
).then(JSON.parse);

// Existing mobile clients send no year and parse the current calendar year.
export function requestedYear(request: Request) {
    const explicit = new URL(request.url).searchParams.get('year');
    if (explicit !== null) return Number(explicit);
    const current = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' });
    return Math.min(Number(current.format(new Date())), calendarYear);
}

async function options(year: number, parents: string[]): Promise<Place[]> {
    const values = new Map<string, Place>();
    const prefix = parents.length ? parents.join('/').normalize('NFC') + '/' : '';
    for (const [filename, entry] of Object.entries(await catalog)) {
        if (year === 2026 ? !entry.has2026 : entry.year !== year) continue;
        if (!filename.startsWith(prefix)) continue;
        const [value, child] = filename.slice(prefix.length, -4).split('/');
        if (values.has(value)) continue;
        const label = year !== 2027 ? undefined : (child ? names2027.get(prefix + value) : entry.label2027);
        const name = !parents.length && value === 'TURKIYE' ? 'TÜRKİYE' : (label ?? value);
        const place: Place = { name, value };
        if (parents.length === 1 && !child) place.leaf = true;
        values.set(value, place);
    }
    return [...values.values()].sort((a, b) => {
        if (!parents.length && a.value === 'TURKIYE') return -1;
        if (!parents.length && b.value === 'TURKIYE') return 1;
        return collator.compare(a.name, b.name);
    });
}

export function fetchCountries(year: number) {
    return options(year, []);
}

export function fetchCities(country: string, year: number) {
    return options(year, [country]);
}

export function fetchDistricts(country: string, city: string, year: number) {
    return options(year, [country, city]);
}

export async function readCalendar(year: number, parts: string[]) {
    const filename = parts.join('/').normalize('NFC') + '.txt';
    const entry = (await catalog)[filename];
    if (!entry || (year === 2026 ? !entry.has2026 : year !== entry.year)) return null;
    const compressed = await readFile(path.join(process.cwd(), '.calendar-data', entry.key + '.json.gz'));
    const data = JSON.parse((await decompress(compressed)).toString('utf8'));
    const encoded = data[filename]?.[year];
    return encoded ? Buffer.from(encoded, 'base64') : null;
}
