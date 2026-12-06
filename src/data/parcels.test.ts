import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  ParcelDataError,
  addressLabel,
  dataUrl,
  decodeAddressIndex,
  decodeParcels,
  describeCandidates,
  heritageStatusFromLayer,
  loadAddressIndex,
  normaliseStreet,
  parseAddressQuery,
  searchAddresses,
  toRulesParcel,
  type AddressIndex,
  type AddressIndexFile,
  type ParcelTable,
  type ParcelsFile,
} from './parcels';

const root = join(__dirname, '..', '..');
const readJson = <T>(p: string): T => JSON.parse(readFileSync(join(root, p), 'utf8')) as T;

// ---------------------------------------------------------------- small fixture

const fixtureParcels: ParcelsFile = {
  format: 'dwv-parcels/columnar-1',
  dataAsOf: '2026-12-06',
  fields: [
    'addr', 'unit', 'pid', 'folio', 'zone', 'zoneName', 'zoneBylawUrl', 'lotAreaM2', 'built', 'isStrata', 'wildfire',
    'foreshoreDpa', 'heritage', 'heritageStatus', 'use', 'neighbourhood', 'ocpDesignation', 'legal', 'postalCode',
  ],
  lookups: {
    zoneName: ['Single Family Residential', 'Multi Family Residential'],
    zoneBylawUrl: ['https://example.test/zoning.pdf'],
    use: ['Single family dwelling', 'Strata-lot residence'],
    neighbourhood: ['Caulfeild', 'Ambleside'],
    ocpDesignation: ['Detached Residential'],
    heritageStatus: ['Designated', 'Designated & HRA', 'Nominated', 'Registered', 'Support'],
  },
  booleans: ['isStrata', 'wildfire', 'foreshoreDpa', 'heritage'],
  constants: { nestingSiteBuffer: null, watercourse: null },
  rows: [
    ['22 Glenmore Drive', null, '005-101-484', '20-0128-003', 'RM4', 1, null, 1817, 1958, 1, 1, 0, 0, null, 1, 1, 0, 'STRATA LOT 3', 'V7S 1A4'],
    ['2167 Bellevue Avenue', '101', '003-106-713', '10-0617-025', 'RM2', 1, null, 2000, null, 1, 0, 1, 0, null, 1, 1, 0, 'SL 25', 'V7V 1C3'],
    ['2167 Bellevue Avenue', '101', '003-107-761', '10-0617-041', 'RM2', 1, null, 2000, null, 1, 0, 1, 0, null, 1, 1, 0, 'SL 41', 'V7V 1C3'],
    ['2167 Bellevue Avenue', '201', '003-106-268', '10-0617-001', 'RM2', 1, null, 2000, null, 1, 0, 1, 0, null, 1, 1, 0, 'SL 1', 'V7V 1C3'],
    ['5000 Marine Drive', null, '001-000-001', '04-0001', 'RS3', 0, 0, 900, 1985, 0, 0, 0, 1, 3, 0, 0, 0, 'LOT 1', null],
    ['1500 Oxley Street North', null, null, null, null, null, null, null, null, null, null, null, null, 4, null, null, null, null, null],
    ['1200 St Andrews Road', null, '001-000-002', '05-0001', 'RS5', 0, 0, 1200, 2001, 0, 0, 0, 0, null, 0, 1, 0, 'LOT 2', null],
    ['2400 Marine Drive', 'PH1', '001-000-003', '06-0001-001', 'RM1', 1, null, 3000, 1972, 1, 0, 0, 0, null, 1, 1, 0, 'SL 9', null],
    ['1000 22nd Street', null, '001-000-004', '07-0001', 'RS4', 0, 0, 700, 1990, 0, 0, 0, 0, null, 0, 1, 0, 'LOT 4', null],
  ],
};

const fixtureIndexFile: AddressIndexFile = {
  format: 'dwv-address-index/1',
  dataAsOf: '2026-12-06',
  streets: ['22nd Street', 'Bellevue Avenue', 'Glenmore Drive', 'Marine Drive', 'Oxley Street North', 'St Andrews Road'],
  rows: [
    [22, 2, null],
    [2167, 1, '101'],
    [2167, 1, '101'],
    [2167, 1, '201'],
    [5000, 3, null],
    [1500, 4, null],
    [1200, 5, null],
    [2400, 3, 'PH1'],
    [1000, 0, null],
  ],
};

describe('decodeParcels', () => {
  const table = decodeParcels(fixtureParcels);

  it('decodes lookups, booleans, constants and nulls', () => {
    const r = table.get(0);
    expect(r).toMatchObject({
      row: 0,
      addr: '22 Glenmore Drive',
      unit: null,
      pid: '005-101-484',
      zone: 'RM4',
      zoneName: 'Multi Family Residential',
      zoneBylawUrl: null,
      lotAreaM2: 1817,
      built: 1958,
      isStrata: true,
      wildfire: true,
      foreshoreDpa: false,
      heritage: false,
      heritageStatus: null,
      use: 'Strata-lot residence',
      neighbourhood: 'Ambleside',
      nestingSiteBuffer: null,
      watercourse: null,
    });
    expect(table.get(4).heritageStatus).toBe('Registered');
    expect(table.get(5).isStrata).toBeNull();
    expect(table.count).toBe(9);
    expect(table.dataAsOf).toBe('2026-12-06');
  });

  it('rejects the wrong format, missing fields, bad lookup indexes and missing rows', () => {
    expect(() => decodeParcels({ ...fixtureParcels, format: 'other' })).toThrow(ParcelDataError);
    expect(() => decodeParcels({ ...fixtureParcels, fields: fixtureParcels.fields.filter((f) => f !== 'zone') })).toThrow(/zone/);
    const bad = decodeParcels({ ...fixtureParcels, rows: [['1 A Street', null, null, null, null, 99]] });
    expect(() => bad.get(0)).toThrow(/lookup/);
    expect(() => table.get(999)).toThrow(ParcelDataError);
  });
});

describe('toRulesParcel', () => {
  const table = decodeParcels(fixtureParcels);

  it('maps to trigger-vocabulary names', () => {
    const p = toRulesParcel(table.get(1), table.dataAsOf);
    expect(p).toMatchObject({
      row: 1,
      civic_address: '2167 Bellevue Avenue',
      unit: '101',
      address_label: '101-2167 Bellevue Avenue',
      zone: 'RM2',
      zoning_class: 'Multi Family Residential',
      lot_area_m2: 2000,
      year_built: null,
      is_strata_unit: true,
      wildfire_dpa: false,
      foreshore_dpa: true,
      heritage_status: 'none',
      nesting_buffer: null,
      dpa_codes: null,
      elevation_m: null,
      data_as_of: '2026-12-06',
    });
  });

  it('treats unknown booleans as false for DPA flags', () => {
    const p = toRulesParcel(table.get(5), table.dataAsOf);
    expect(p.is_strata_unit).toBe(false);
    expect(p.wildfire_dpa).toBe(false);
    expect(p.foreshore_dpa).toBe(false);
  });

  it('maps heritage labels: Registered/Designated → register; Support/Nominated → none', () => {
    expect(heritageStatusFromLayer('Registered')).toBe('register');
    expect(heritageStatusFromLayer('Designated')).toBe('register');
    expect(heritageStatusFromLayer('Designated & HRA')).toBe('register');
    expect(heritageStatusFromLayer('Support')).toBe('none');
    expect(heritageStatusFromLayer('Nominated')).toBe('none');
    expect(heritageStatusFromLayer(null)).toBe('none');
    const p = toRulesParcel(table.get(4), table.dataAsOf);
    expect(p.heritage_status).toBe('register');
    expect(p.heritage_status_raw).toBe('Registered');
    expect(toRulesParcel(table.get(5), table.dataAsOf).heritage_status_raw).toBe('Support');
  });
});

describe('normaliseStreet', () => {
  it.each([
    ['Glenmore Dr', 'glenmore drive'],
    ['Glenmore Drive', 'glenmore drive'],
    ['Bellevue Ave.', 'bellevue avenue'],
    ['Bellevue Av', 'bellevue avenue'],
    ['St Andrews Rd', 'st andrews road'],
    ['Saint Andrews Road', 'st andrews road'],
    ['St. Andrews Road', 'st andrews road'],
    ['Altamont Cres', 'altamont crescent'],
    ['22nd St', '22nd street'],
    ['Oxley St N', 'oxley street north'],
    ['Oxley Street North', 'oxley street north'],
    ['Deer Ridge Pl', 'deer ridge place'],
    ['Almondel Ct', 'almondel court'],
    ['Upper Levels Hwy', 'upper levels highway'],
  ])('%s → %s', (input, expected) => {
    expect(normaliseStreet(input)).toBe(expected);
  });
});

describe('parseAddressQuery', () => {
  it.each([
    ['22 Glenmore Dr', { house: 22, unit: null, street: 'glenmore drive' }],
    ['Unit 3, 22 Glenmore Dr', { house: 22, unit: '3', street: 'glenmore drive' }],
    ['unit 3 22 glenmore drive', { house: 22, unit: '3', street: 'glenmore drive' }],
    ['#3 22 Glenmore Dr', { house: 22, unit: '3', street: 'glenmore drive' }],
    ['3-22 Glenmore', { house: 22, unit: '3', street: 'glenmore' }],
    ['3 - 22 Glenmore Dr', { house: 22, unit: '3', street: 'glenmore drive' }],
    ['22 Glenmore Dr Unit 3', { house: 22, unit: '3', street: 'glenmore drive' }],
    ['22 Glenmore Dr, #3', { house: 22, unit: '3', street: 'glenmore drive' }],
    ['Suite 101, 2167 Bellevue Ave', { house: 2167, unit: '101', street: 'bellevue avenue' }],
    ['PH1-2400 Marine Dr', { house: 2400, unit: 'PH1', street: 'marine drive' }],
    ['ph1 - 2400 marine drive', { house: 2400, unit: 'PH1', street: 'marine drive' }],
    ['22 Glenmore Drive, West Vancouver, BC V7S 1A4', { house: 22, unit: null, street: 'glenmore drive' }],
    ['22 Glenmore Dr West Vancouver', { house: 22, unit: null, street: 'glenmore drive' }],
    ['22nd St', { house: null, unit: null, street: '22nd street' }],
    ['1000 22nd St', { house: 1000, unit: null, street: '22nd street' }],
    ['Northwood Dr', { house: null, unit: null, street: 'northwood drive' }],
  ])('%s', (input, expected) => {
    expect(parseAddressQuery(input)).toMatchObject(expected);
  });
});

describe('searchAddresses (fixture)', () => {
  const index = decodeAddressIndex(fixtureIndexFile);

  it('finds an address with an abbreviated street type', () => {
    const r = searchAddresses(index, '22 Glenmore Dr');
    expect(r.map((m) => m.label)).toEqual(['22 Glenmore Drive']);
    expect(r[0]).toMatchObject({ rows: [0], unitMatch: 'none-given' });
  });

  it('matches a partly typed street', () => {
    expect(searchAddresses(index, '22 glenm')[0]?.label).toBe('22 Glenmore Drive');
    expect(searchAddresses(index, '5000 marine d')[0]?.label).toBe('5000 Marine Drive');
    expect(searchAddresses(index, '5000 marine')[0]?.label).toBe('5000 Marine Drive');
  });

  it('matches a one-letter partial word that is also an abbreviation', () => {
    // "s" would expand to "south"; the raw prefix must still match "St Andrews".
    expect(searchAddresses(index, '1200 s')[0]?.label).toBe('1200 St Andrews Road');
  });

  it('falls back to the base address when the typed unit is not in the snapshot', () => {
    const r = searchAddresses(index, 'Unit 3, 22 Glenmore Dr');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ label: '22 Glenmore Drive', unit: null, unitMatch: 'not-found', rows: [0] });
    expect(searchAddresses(index, '3-22 Glenmore')[0]?.unitMatch).toBe('not-found');
  });

  it('filters to a typed unit', () => {
    const r = searchAddresses(index, '201-2167 Bellevue Ave');
    expect(r.map((m) => m.label)).toEqual(['201-2167 Bellevue Avenue']);
    expect(r[0]?.unitMatch).toBe('exact');
    expect(searchAddresses(index, 'PH1-2400 Marine Dr')[0]).toMatchObject({ unit: 'PH1', unitMatch: 'exact' });
  });

  it('groups an address that maps to more than one parcel', () => {
    const r = searchAddresses(index, 'Unit 101, 2167 Bellevue Avenue');
    expect(r).toHaveLength(1);
    expect(r[0]?.rows).toEqual([1, 2]);
    const table = decodeParcels(fixtureParcels);
    expect(describeCandidates(table, r[0]?.rows ?? [])).toEqual([
      { row: 1, pid: '003-106-713', folio: '10-0617-025', legal: 'SL 25' },
      { row: 2, pid: '003-107-761', folio: '10-0617-041', legal: 'SL 41' },
    ]);
  });

  it('lists every unit at an address when no unit is typed, base address and units in natural order', () => {
    expect(searchAddresses(index, '2167 Bellevue').map((m) => m.label)).toEqual([
      '101-2167 Bellevue Avenue',
      '201-2167 Bellevue Avenue',
    ]);
  });

  it('handles street direction suffixes and Saint', () => {
    expect(searchAddresses(index, '1500 Oxley St N')[0]?.label).toBe('1500 Oxley Street North');
    expect(searchAddresses(index, '1200 Saint Andrews Rd')[0]?.label).toBe('1200 St Andrews Road');
    expect(searchAddresses(index, '1000 22nd St')[0]?.label).toBe('1000 22nd Street');
  });

  it('requires an exact house number and returns nothing for a short query', () => {
    expect(searchAddresses(index, '220 Glenmore Dr')).toEqual([]);
    expect(searchAddresses(index, 'g')).toEqual([]);
    expect(searchAddresses(index, '')).toEqual([]);
  });

  it('searches by street alone and respects the limit', () => {
    expect(searchAddresses(index, 'Marine Dr').map((m) => m.label)).toEqual(['PH1-2400 Marine Drive', '5000 Marine Drive']);
    expect(searchAddresses(index, 'Marine Dr', 1)).toHaveLength(1);
  });

  it('ranks an exact street before a prefix match', () => {
    const idx = decodeAddressIndex({
      ...fixtureIndexFile,
      streets: ['Marine Drive', 'Mariner Close'],
      rows: [[100, 1, null], [100, 0, null]],
    });
    expect(searchAddresses(idx, '100 marine').map((m) => m.label)).toEqual(['100 Marine Drive', '100 Mariner Close']);
  });

  it('rejects a bad index file', () => {
    expect(() => decodeAddressIndex({ ...fixtureIndexFile, format: 'x' })).toThrow(ParcelDataError);
    expect(() => decodeAddressIndex({ ...fixtureIndexFile, rows: [[1, 99, null]] })).toThrow(/street index/);
  });
});

describe('loading', () => {
  it('builds data URLs under the Vite base path', () => {
    expect(dataUrl('parcels.json')).toMatch(/\/data\/parcels\.json$/);
  });

  it('loads through an injected fetch and reports HTTP errors', async () => {
    const ok = async () => ({ ok: true, status: 200, json: async () => fixtureIndexFile });
    const idx = await loadAddressIndex(ok, '/x');
    expect(idx.entries).toHaveLength(9);
    const fail = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(loadAddressIndex(fail, '/missing')).rejects.toThrow(/HTTP 404/);
  });

  it('labels units as unit-house', () => {
    expect(addressLabel('2167 Bellevue Avenue', '101')).toBe('101-2167 Bellevue Avenue');
    expect(addressLabel('22 Glenmore Drive', null)).toBe('22 Glenmore Drive');
  });
});

// ---------------------------------------------------------------- real snapshot

describe('real snapshot (data/ and public/data/)', () => {
  let table: ParcelTable;
  let index: AddressIndex;

  beforeAll(() => {
    table = decodeParcels(readJson<ParcelsFile>('public/data/parcels.json'));
    index = decodeAddressIndex(readJson<AddressIndexFile>('public/data/address-index.json'));
  });

  it('public/data copies are identical to data/ (run `npm run data:sync` if this fails)', () => {
    for (const f of ['parcels.json', 'address-index.json']) {
      expect(readFileSync(join(root, 'public/data', f)).equals(readFileSync(join(root, 'data', f)))).toBe(true);
    }
  });

  it('index rows line up one-to-one with parcel rows', () => {
    expect(index.entries).toHaveLength(table.count);
    expect(table.count).toBe(22800);
    for (const i of [0, 1, 5000, 12345, table.count - 1]) {
      const e = index.entries[i]!;
      const r = table.get(i);
      expect(r.addr).toBe(`${e.house} ${e.street}`);
      expect(r.unit).toBe(e.unit);
    }
  });

  it('decodes every row without error and only known heritage labels', () => {
    const labels = new Set<string | null>();
    for (let i = 0; i < table.count; i++) labels.add(table.get(i).heritageStatus);
    expect([...labels].sort()).toEqual(['Designated', 'Designated & HRA', 'Nominated', 'Registered', 'Support', null].sort());
  });

  it('finds "Unit 3, 22 Glenmore Dr" as the strata lot at 22 Glenmore Drive', () => {
    const r = searchAddresses(index, 'Unit 3, 22 Glenmore Dr');
    expect(r[0]).toMatchObject({ label: '22 Glenmore Drive', unitMatch: 'not-found' });
    const p = toRulesParcel(table.get(r[0]!.rows[0]!), table.dataAsOf);
    expect(p.is_strata_unit).toBe(true);
    expect(p.pid).toBe('005-101-484');
  });

  it('returns several parcel rows for an address listed twice (6398 Bay Street)', () => {
    const r = searchAddresses(index, '6398 Bay St');
    expect(r).toHaveLength(1);
    expect(r[0]!.rows.length).toBe(2);
    const pids = describeCandidates(table, r[0]!.rows).map((c) => c.pid);
    expect(new Set(pids).size).toBe(2);
  });

  it('finds a strata unit by unit-house form', () => {
    const r = searchAddresses(index, '101-2167 Bellevue Ave');
    expect(r[0]).toMatchObject({ label: '101-2167 Bellevue Avenue', unitMatch: 'exact' });
    expect(r[0]!.rows.length).toBe(2);
  });

  it('every street in the index round-trips through its own abbreviation-free search', () => {
    for (const s of index.streets) {
      const e = index.entries.find((x) => x.street === s && x.unit === null) ?? index.entries.find((x) => x.street === s)!;
      const hits = searchAddresses(index, `${e.house} ${s}`, 50);
      expect(hits.some((h) => h.street === s && h.house === e.house), s).toBe(true);
    }
  });
});
