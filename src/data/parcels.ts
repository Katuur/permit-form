/**
 * Parcel snapshot loading, decoding and address search.
 *
 * Data files (written by scripts/build-parcels.py, copied to public/data/ by
 * `npm run data:sync`, served at `<base>/data/`):
 *
 * - `parcels.json` (`dwv-parcels/columnar-1`): `fields` names each column;
 *   columns listed in `lookups` hold an index into that list; columns in
 *   `booleans` are 0/1/null; `constants` apply to every row.
 * - `address-index.json` (`dwv-address-index/1`): `rows[i] = [house,
 *   streetIndex, unit]` describes `parcels.json` row i; the label is
 *   `house + ' ' + streets[streetIndex]`.
 *
 * One civic address (house + street + unit) can map to more than one parcel
 * row (46 such addresses in the 2026-12-06 snapshot); search results group
 * those rows so the form can ask the applicant to pick by PID or legal
 * description. Strata units are rows of their own (isStrata), sometimes with
 * a unit number and sometimes as their own civic address.
 */
import type { HeritageStatus, Parcel } from '../rules/contract';

export const PARCELS_FORMAT = 'dwv-parcels/columnar-1';
export const ADDRESS_INDEX_FORMAT = 'dwv-address-index/1';

/** Raw `parcels.json`. */
export interface ParcelsFile {
  format: string;
  dataAsOf: string;
  fields: string[];
  lookups: Record<string, string[]>;
  booleans: string[];
  constants: Record<string, unknown>;
  rows: unknown[][];
}

/** Raw `address-index.json`. */
export interface AddressIndexFile {
  format: string;
  dataAsOf: string;
  note?: string;
  streets: string[];
  rows: [number, number, string | null][];
}

/** One decoded `parcels.json` row, with the file's own field names. */
export interface ParcelRecord {
  /** Row number in parcels.json (and address-index.json). */
  row: number;
  /** Civic address without unit, e.g. "1935 11th Place". */
  addr: string;
  unit: string | null;
  pid: string | null;
  folio: string | null;
  /** Zone code; split-zoned lots join codes with "/" (e.g. "RS6/M1"). */
  zone: string | null;
  zoneName: string | null;
  zoneBylawUrl: string | null;
  lotAreaM2: number | null;
  built: number | null;
  isStrata: boolean | null;
  wildfire: boolean | null;
  foreshoreDpa: boolean | null;
  /** True when the heritage layer lists the folio as Registered or Designated. */
  heritage: boolean | null;
  /** Raw heritage layer label: Designated, Designated & HRA, Nominated, Registered, Support, or null. */
  heritageStatus: string | null;
  use: string | null;
  neighbourhood: string | null;
  ocpDesignation: string | null;
  legal: string | null;
  postalCode: string | null;
  /** Constant null in the 2026-12-06 snapshot (needs a spatial join). */
  nestingSiteBuffer: boolean | null;
  /** Constant null in the 2026-12-06 snapshot (no layer published). */
  watercourse: boolean | null;
}

export class ParcelDataError extends Error {
  override name = 'ParcelDataError';
}

const REQUIRED_FIELDS = [
  'addr', 'unit', 'pid', 'folio', 'zone', 'zoneName', 'zoneBylawUrl', 'lotAreaM2', 'built', 'isStrata',
  'wildfire', 'foreshoreDpa', 'heritage', 'heritageStatus', 'use', 'neighbourhood', 'ocpDesignation', 'legal',
  'postalCode',
] as const;

/** Decoded parcel table with random access by row number. */
export interface ParcelTable {
  dataAsOf: string;
  count: number;
  get(row: number): ParcelRecord;
}

/** Validate and wrap a `parcels.json` payload. Rows are decoded lazily. */
export function decodeParcels(file: ParcelsFile): ParcelTable {
  if (!file || file.format !== PARCELS_FORMAT) {
    throw new ParcelDataError(`parcels.json: expected format ${PARCELS_FORMAT}, got ${String(file?.format)}`);
  }
  if (!Array.isArray(file.fields) || !Array.isArray(file.rows)) {
    throw new ParcelDataError('parcels.json: fields and rows must be arrays');
  }
  const col = new Map<string, number>();
  file.fields.forEach((f, j) => col.set(f, j));
  for (const f of REQUIRED_FIELDS) {
    if (!col.has(f)) throw new ParcelDataError(`parcels.json: missing field ${f}`);
  }
  const lookups = file.lookups ?? {};
  const booleans = new Set(file.booleans ?? []);
  const constants = file.constants ?? {};

  const value = (raw: unknown[], field: string): unknown => {
    const j = col.get(field);
    if (j === undefined) return field in constants ? constants[field] : null;
    let v = raw[j] ?? null;
    const lk = lookups[field];
    if (lk && v !== null) {
      if (typeof v !== 'number' || lk[v] === undefined) {
        throw new ParcelDataError(`parcels.json: bad lookup index ${String(v)} for ${field}`);
      }
      v = lk[v] ?? null;
    }
    if (booleans.has(field)) v = v === null ? null : v === 1 || v === true;
    return v;
  };
  const str = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));
  const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const bool = (v: unknown): boolean | null => (v === null || v === undefined ? null : Boolean(v));

  return {
    dataAsOf: file.dataAsOf,
    count: file.rows.length,
    get(row: number): ParcelRecord {
      const raw = file.rows[row];
      if (!raw) throw new ParcelDataError(`parcels.json: no row ${row}`);
      return {
        row,
        addr: String(value(raw, 'addr') ?? ''),
        unit: str(value(raw, 'unit')),
        pid: str(value(raw, 'pid')),
        folio: str(value(raw, 'folio')),
        zone: str(value(raw, 'zone')),
        zoneName: str(value(raw, 'zoneName')),
        zoneBylawUrl: str(value(raw, 'zoneBylawUrl')),
        lotAreaM2: num(value(raw, 'lotAreaM2')),
        built: num(value(raw, 'built')),
        isStrata: bool(value(raw, 'isStrata')),
        wildfire: bool(value(raw, 'wildfire')),
        foreshoreDpa: bool(value(raw, 'foreshoreDpa')),
        heritage: bool(value(raw, 'heritage')),
        heritageStatus: str(value(raw, 'heritageStatus')),
        use: str(value(raw, 'use')),
        neighbourhood: str(value(raw, 'neighbourhood')),
        ocpDesignation: str(value(raw, 'ocpDesignation')),
        legal: str(value(raw, 'legal')),
        postalCode: str(value(raw, 'postalCode')),
        nestingSiteBuffer: bool(value(raw, 'nestingSiteBuffer')),
        watercourse: bool(value(raw, 'watercourse')),
      };
    },
  };
}

/** Heritage layer labels that mean "on the Municipal Heritage Register" (or stronger). */
const HERITAGE_REGISTER_LABELS = new Set(['Registered', 'Designated', 'Designated & HRA']);

/**
 * Map a heritage layer label to the matrix enum. The public layer has no
 * Lower Caulfeild HCA flag (Q-HER-1), so GIS data never yields
 * `lower_caulfeild_hca`; the form asks the applicant instead.
 */
export function heritageStatusFromLayer(label: string | null): HeritageStatus {
  return label !== null && HERITAGE_REGISTER_LABELS.has(label) ? 'register' : 'none';
}

/** "101-2167 Bellevue Avenue" or "1935 11th Place". */
export function addressLabel(addr: string, unit: string | null): string {
  return unit ? `${unit}-${addr}` : addr;
}

/** Convert a decoded row to the rules-facing `Parcel` (trigger vocabulary names). */
export function toRulesParcel(rec: ParcelRecord, dataAsOf: string): Parcel {
  return {
    row: rec.row,
    civic_address: rec.addr,
    unit: rec.unit,
    address_label: addressLabel(rec.addr, rec.unit),
    pid: rec.pid,
    folio: rec.folio,
    legal_description: rec.legal,
    postal_code: rec.postalCode,
    zone: rec.zone,
    zoning_class: rec.zoneName,
    zone_bylaw_url: rec.zoneBylawUrl,
    lot_area_m2: rec.lotAreaM2,
    year_built: rec.built,
    ocp_designation: rec.ocpDesignation,
    actual_use: rec.use,
    neighbourhood: rec.neighbourhood,
    is_strata_unit: rec.isStrata === true,
    wildfire_dpa: rec.wildfire === true,
    foreshore_dpa: rec.foreshoreDpa === true,
    heritage_status: heritageStatusFromLayer(rec.heritageStatus),
    heritage_status_raw: rec.heritageStatus,
    nesting_buffer: rec.nestingSiteBuffer,
    watercourse: rec.watercourse,
    dpa_codes: null,
    elevation_m: null,
    data_as_of: dataAsOf,
  };
}

// ------------------------------------------------------------------ address index

export interface AddressEntry {
  row: number;
  house: number;
  /** Index into AddressIndex.streets. */
  streetIndex: number;
  street: string;
  unit: string | null;
}

export interface AddressIndex {
  dataAsOf: string;
  streets: string[];
  entries: AddressEntry[];
  /** Normalised street name per street index (see normaliseStreet). */
  streetKeys: string[];
}

export function decodeAddressIndex(file: AddressIndexFile): AddressIndex {
  if (!file || file.format !== ADDRESS_INDEX_FORMAT) {
    throw new ParcelDataError(`address-index.json: expected format ${ADDRESS_INDEX_FORMAT}, got ${String(file?.format)}`);
  }
  if (!Array.isArray(file.streets) || !Array.isArray(file.rows)) {
    throw new ParcelDataError('address-index.json: streets and rows must be arrays');
  }
  const entries = file.rows.map(([house, si, unit], row): AddressEntry => {
    const street = file.streets[si];
    if (street === undefined) throw new ParcelDataError(`address-index.json: bad street index ${si} in row ${row}`);
    return { row, house, streetIndex: si, street, unit: unit ?? null };
  });
  return { dataAsOf: file.dataAsOf, streets: file.streets, entries, streetKeys: file.streets.map(normaliseStreet) };
}

/** Street-type and direction abbreviations, keyed by normalised token. */
const STREET_ABBREVIATIONS: Record<string, string> = {
  ave: 'avenue', av: 'avenue', avenue: 'avenue',
  dr: 'drive', drv: 'drive', drive: 'drive',
  rd: 'road', road: 'road',
  cres: 'crescent', cr: 'crescent', cresc: 'crescent', crt: 'court', crescent: 'crescent',
  st: 'street', str: 'street', street: 'street',
  pl: 'place', plc: 'place', place: 'place',
  ct: 'court', court: 'court',
  cl: 'close', close: 'close',
  ln: 'lane', lane: 'lane',
  hwy: 'highway', highway: 'highway',
  ter: 'terrace', terr: 'terrace', tce: 'terrace', terrace: 'terrace',
  wy: 'way', way: 'way',
  trl: 'trail', tr: 'trail', trail: 'trail',
  blvd: 'boulevard',
  n: 'north', north: 'north',
  s: 'south', south: 'south',
};
/** Tokens that may follow a street type (Oxley Street North, Park Royal South). */
const DIRECTIONS = new Set(['north', 'south', 'n', 's']);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

/**
 * Normalise a street name for matching: lower case, punctuation removed, and
 * street-type / direction abbreviations expanded. "St" means Street only as the
 * last word (or before North/South); elsewhere it is Saint ("St Andrews Road"),
 * and "Saint" is written "st". Ordinals keep their suffix ("22nd street").
 */
export function normaliseStreet(street: string): string {
  const t = tokens(street).map((w) => (w === 'saint' ? 'st' : w));
  const out = t.map((w, i) => {
    const rest = t.slice(i + 1);
    const isTail = rest.length === 0 || (rest.length === 1 && DIRECTIONS.has(rest[0] ?? ''));
    if (i === 0) return w; // a leading word is never a street type ("St Andrews", "N" is not used first)
    if (w === 'st' && !isTail) return 'st';
    if ((w === 'n' || w === 's') && i !== t.length - 1) return w;
    return STREET_ABBREVIATIONS[w] ?? w;
  });
  return out.join(' ');
}

/** A free-text address query split into parts. */
export interface ParsedAddressQuery {
  house: number | null;
  unit: string | null;
  /** Normalised street text with abbreviations expanded (may be a partial prefix while typing). */
  street: string;
  /** The same text without abbreviation expansion, for partial words ("marine s"). */
  streetRaw: string;
}

const UNIT_WORDS = '(?:(?:unit|suite|ste|apt|apartment|number)\\b\\s*|no\\.?\\s+|#\\s*)';

function cleanUnit(u: string): string {
  return u.toUpperCase().replace(/^#/, '').replace(/[^A-Z0-9]/g, '');
}

/**
 * Parse what a person types into the address box. Handles:
 * "22 Glenmore Dr", "Unit 3, 22 Glenmore Dr", "#3 22 Glenmore Drive",
 * "22 Glenmore Dr Unit 3", "22 Glenmore Dr #3", "3-22 Glenmore", "PH1 - 2167
 * Bellevue Ave", and trailing ", West Vancouver, BC V7S 1A4".
 */
export function parseAddressQuery(input: string): ParsedAddressQuery {
  let s = ` ${input.toLowerCase().replace(/\s+/g, ' ')} `;
  // Drop city, province, country and postal code.
  s = s
    .replace(/\b[a-z]\d[a-z] ?\d[a-z]\d\b/g, ' ')
    .replace(/,?\s*\b(w\.?|west) vancouver\b/g, ' ')
    .replace(/,?\s*\b(b\.?c\.?|british columbia|canada)\s*$/g, ' ')
    .replace(/,?\s*\b(b\.?c\.?|british columbia|canada)\b(?=\s*,|\s*$)/g, ' ');
  s = s.trim().replace(/[\s,]+$/, '');

  let unit: string | null = null;
  // Leading unit: "unit 3, 22 ..." / "#3 22 ..." / "suite 101 - 2167 ...".
  let m = new RegExp(`^${UNIT_WORDS}([a-z0-9]+)\\s*[,-]?\\s*(.*)$`).exec(s);
  if (m && /\d/.test(m[2] ?? '')) {
    unit = cleanUnit(m[1] ?? '');
    s = m[2] ?? '';
  }
  // Trailing unit: "... unit 3" / "..., #3".
  m = new RegExp(`^(.*?)[\\s,]+${UNIT_WORDS}([a-z0-9]+)$`).exec(s);
  if (!unit && m && /^\d+\s+\S/.test(m[1] ?? '')) {
    unit = cleanUnit(m[2] ?? '');
    s = m[1] ?? '';
  }
  // Unit-house: "3-22 glenmore", "ph1 - 2167 bellevue".
  m = /^([a-z]*\d*[a-z0-9]*)\s*-\s*(\d+)\b\s*(.*)$/.exec(s);
  if (!unit && m && m[1]) {
    unit = cleanUnit(m[1]);
    s = `${m[2]} ${m[3] ?? ''}`;
  }
  m = /^(\d+)\b\s*,?\s*(.*)$/.exec(s.trim());
  const house = m ? Number(m[1]) : null;
  const streetText = m ? (m[2] ?? '') : s;
  return { house, unit: unit || null, street: normaliseStreetPrefix(streetText), streetRaw: tokens(streetText).map((w) => (w === 'saint' ? 'st' : w)).join(' ') };
}

/** Normalise a possibly partial street: abbreviations expanded only for complete tokens. */
function normaliseStreetPrefix(text: string): string {
  const t = tokens(text);
  if (t.length === 0) return '';
  return normaliseStreet(t.join(' '));
}

/** One selectable address; `rows` has more than one entry when the address maps to several parcels. */
export interface AddressMatch {
  label: string;
  house: number;
  street: string;
  unit: string | null;
  rows: number[];
  /**
   * `exact`: the typed unit matched. `none-given`: no unit typed.
   * `not-found`: a unit was typed but this address has no such unit in the
   * snapshot (strata units are sometimes separate civic addresses instead),
   * so the base address is offered.
   */
  unitMatch: 'exact' | 'none-given' | 'not-found';
}

function streetMatches(key: string, query: string): 0 | 1 | 2 {
  if (!query) return 1;
  if (key === query) return 2;
  if (key.startsWith(query)) return 1;
  // Token-wise prefix: "glenmore dri" vs "glenmore drive"; "bellevue av" vs "bellevue avenue".
  const k = key.split(' ');
  const q = query.split(' ');
  if (q.length > k.length) return 0;
  return q.every((w, i) => (k[i] ?? '').startsWith(w)) ? 1 : 0;
}

function unitSortKey(u: string | null): string {
  if (u === null) return '';
  return u.replace(/\d+/g, (d) => d.padStart(6, '0'));
}

/**
 * Search the address index. A house number must match exactly; the street
 * text matches as a prefix (abbreviations allowed); a unit, if typed, filters
 * to that unit, falling back to the base address when the unit is unknown.
 * Results are grouped by (house, street, unit). Exact street matches rank
 * before prefix matches, then by street, house, and unit (no unit first).
 */
export function searchAddresses(index: AddressIndex, query: string, limit = 10): AddressMatch[] {
  const q = parseAddressQuery(query);
  if (q.house === null && q.street.length < 2) return [];

  const groups = new Map<string, { m: AddressMatch; rank: number; si: number }>();
  const streetRank = index.streetKeys.map((k) => Math.max(streetMatches(k, q.street), streetMatches(k, q.streetRaw)) as 0 | 1 | 2);
  for (const e of index.entries) {
    if (q.house !== null && e.house !== q.house) continue;
    const si = e.streetIndex;
    const rank = streetRank[si] ?? 0;
    if (rank === 0) continue;
    const key = `${e.house}|${e.street}|${e.unit ?? ''}`;
    const g = groups.get(key);
    if (g) g.m.rows.push(e.row);
    else {
      groups.set(key, {
        rank,
        si,
        m: { label: addressLabel(`${e.house} ${e.street}`, e.unit), house: e.house, street: e.street, unit: e.unit, rows: [e.row], unitMatch: 'none-given' },
      });
    }
  }
  let found = [...groups.values()];
  if (q.unit !== null) {
    const exact = found.filter((g) => g.m.unit !== null && cleanUnit(g.m.unit) === q.unit);
    if (exact.length > 0) {
      found = exact;
      found.forEach((g) => (g.m.unitMatch = 'exact'));
    } else {
      const base = found.filter((g) => g.m.unit === null);
      found = (base.length > 0 ? base : found);
      found.forEach((g) => (g.m.unitMatch = 'not-found'));
    }
  }
  found.sort(
    (a, b) =>
      b.rank - a.rank ||
      a.m.street.localeCompare(b.m.street) ||
      a.m.house - b.m.house ||
      unitSortKey(a.m.unit).localeCompare(unitSortKey(b.m.unit)),
  );
  return found.slice(0, limit).map((g) => g.m);
}

/** Details that let an applicant choose between parcels sharing one address. */
export interface ParcelCandidate {
  row: number;
  pid: string | null;
  folio: string | null;
  legal: string | null;
}

export function describeCandidates(table: ParcelTable, rows: number[]): ParcelCandidate[] {
  return rows.map((row) => {
    const r = table.get(row);
    return { row, pid: r.pid, folio: r.folio, legal: r.legal };
  });
}

// ------------------------------------------------------------------ loading

/** URL of a file in public/data/, respecting the Vite base path (/permit-form/ in production). */
export function dataUrl(name: string): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return `${base.endsWith('/') ? base : `${base}/`}data/${name}`;
}

type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

async function fetchJson(url: string, fetchImpl: FetchLike): Promise<unknown> {
  const res = await fetchImpl(url);
  if (!res.ok) throw new ParcelDataError(`could not load ${url}: HTTP ${res.status}`);
  return res.json();
}

/** Load the small autocomplete index (about 59 kB gzipped). */
export async function loadAddressIndex(fetchImpl: FetchLike = fetch, url = dataUrl('address-index.json')): Promise<AddressIndex> {
  return decodeAddressIndex((await fetchJson(url, fetchImpl)) as AddressIndexFile);
}

/** Load the full parcel table (about 400 kB gzipped); fetch once, after an address is picked or in the background. */
export async function loadParcels(fetchImpl: FetchLike = fetch, url = dataUrl('parcels.json')): Promise<ParcelTable> {
  return decodeParcels((await fetchJson(url, fetchImpl)) as ParcelsFile);
}
