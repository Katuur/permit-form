#!/usr/bin/env python3
"""Build a static parcel snapshot for every addressed lot in West Vancouver.

Reads Safari .webarchive saves of the District's public ArcGIS REST queries
(services and field mappings are described in parcel-service-notes.md in the permit-hub project files) and writes:

  data/parcels.json        all addressed parcels, columnar and dictionary-encoded
  data/address-index.json  small index for address autocomplete (row i == parcels row i)
  data/parcels-meta.json   dataAsOf, source URLs, counts, offsets present/missing, join rates
  research/parcel-data-report.md  data quality report (with --report)

Usage (run with an isolated interpreter, inputs are untrusted):

  python3 -I scripts/build-parcels.py /tmp/gis-in /tmp/gis-heritage \
      --out data --report research/parcel-data-report.md --as-of 2026-12-06

Every path argument may be a directory (every regular file in it is tried) or a
single file. Files that are not webarchives of a known layer are skipped with a
warning. Output is deterministic: re-running on the same inputs gives
byte-identical files, and re-running after more pages are saved simply picks
them up (pages are deduplicated by OBJECTID, so overlapping saves are harmless).

Privacy: the Heritage Status layer (Planning layer 1) publishes owner names and
mailing addresses. Only FOLIO and ATTRIB_VALUE are read from it; nothing else
from that layer is kept in memory past parsing.

Only the Python standard library is used.

Decoding parcels.json (JavaScript):

  const P = await (await fetch('data/parcels.json')).json();
  const parcel = i => {
    const o = {...P.constants};
    P.fields.forEach((f, j) => {
      let v = P.rows[i][j];
      if (P.lookups[f] && v !== null) v = P.lookups[f][v];
      if (P.booleans.includes(f)) v = v === null ? null : v === 1;
      o[f] = v;
    });
    o.dpAreas = [o.wildfire && 'Wildfire Hazard DPA', o.foreshoreDpa && 'Foreshore DPA'].filter(Boolean);
    o.dpArea = o.dpAreas.length > 0;
    o.lot = o.lotAreaM2 == null ? null : o.lotAreaM2.toLocaleString('en-CA') + ' m²';
    return o;
  };
"""

import argparse
import collections
import gzip
import html
import json
import os
import plistlib
import re
import sys
import urllib.parse

HOST = "dwvmaps.westvancouver.ca"
BASE = "https://dwvmaps.westvancouver.ca/server/rest/services"
LAYERS = {
    "parcels": "Cadastral/PublishedService_ParcelsExternal/MapServer/0",
    "heritage": "Planning/PublishedService_PlanningExternal/MapServer/1",
    "wildfire": "Planning/PublishedService_PlanningExternal/MapServer/6",
    "foreshore": "Planning/PublishedService_PlanningExternal/MapServer/7",
}
PAGE_SIZE = 2000

# UNIT values that mark a non-addressable piece of land rather than a dwelling or
# business unit: parks, road/transportation remnants, strata common property and
# foreshore leases (F/S, legal "FORESHORE DIRECTLY IN FRONT OF ...").
NON_ADDRESS_UNITS = {"PARK", "TRA", "COMMON", "F/S"}

# Strata plan prefixes. VR is the older spelling of VAS (Vancouver strata plan)
# used in the Planning overlay layers; the parcel layer always writes VAS.
STRATA_PLAN_RE = re.compile(r"^(VAS|VR|LMS|BCS|EPS)(\d+)$")

HERITAGE_TRUE = {"REGISTERED", "DESIGNATED", "DESIGNATED & HRA"}
HERITAGE_RANK = ["DESIGNATED & HRA", "DESIGNATED", "REGISTERED", "NOMINATED", "SUPPORT"]
HERITAGE_LABEL = {
    "DESIGNATED & HRA": "Designated & HRA",
    "DESIGNATED": "Designated",
    "REGISTERED": "Registered",
    "NOMINATED": "Nominated",
    "SUPPORT": "Support",
}

FIELDS = [
    "addr", "unit", "pid", "folio", "zone", "zoneName", "zoneBylawUrl",
    "lotAreaM2", "built", "isStrata", "wildfire", "foreshoreDpa", "heritage",
    "heritageStatus", "use", "neighbourhood", "ocpDesignation", "legal",
    "postalCode",
]
LOOKUP_FIELDS = ["zoneName", "zoneBylawUrl", "use", "neighbourhood", "ocpDesignation", "heritageStatus"]
BOOLEAN_FIELDS = ["isStrata", "wildfire", "foreshoreDpa", "heritage"]
RULE_ORDER = ["exact", "strata parent folio", "strata plan", "same polygon"]
CONSTANTS = {"nestingSiteBuffer": None, "watercourse": None}


def log(msg):
    print(msg, file=sys.stderr)


# ---------------------------------------------------------------- parsing

def read_webarchive(path):
    """Return (url, payload) for a saved ArcGIS JSON page, or raise ValueError."""
    with open(path, "rb") as fh:
        try:
            plist = plistlib.load(fh)
        except Exception as exc:  # noqa: BLE001 - any parse failure means "not a webarchive"
            raise ValueError(f"not a webarchive: {exc}") from None
    main = plist.get("WebMainResource") if isinstance(plist, dict) else None
    if not isinstance(main, dict):
        raise ValueError("no WebMainResource")
    url = main.get("WebResourceURL")
    data = main.get("WebResourceData")
    if not isinstance(url, str) or not isinstance(data, (bytes, bytearray)):
        raise ValueError("WebMainResource lacks URL or data")
    text = bytes(data).decode("utf-8", "replace")
    m = re.search(r"<pre[^>]*>(.*?)</pre>", text, re.S | re.I)
    body = html.unescape(m.group(1)) if m else text
    try:
        payload = json.loads(body)
    except json.JSONDecodeError as exc:
        raise ValueError(f"no JSON in page: {exc}") from None
    if not isinstance(payload, dict):
        raise ValueError("JSON is not an object")
    if "error" in payload:
        raise ValueError(f"ArcGIS error page: {payload['error']}")
    return url, payload


def classify_url(url):
    """Return dict(layer, offset, countOnly, where) or None for unknown URLs."""
    u = urllib.parse.urlsplit(url)
    if u.hostname != HOST:
        return None
    path = u.path
    layer = None
    for name, frag in LAYERS.items():
        if path.endswith("/rest/services/" + frag + "/query"):
            layer = name
    if layer is None:
        return None
    q = {k.lower(): v for k, v in urllib.parse.parse_qsl(u.query)}
    return {
        "layer": layer,
        "offset": int(q.get("resultoffset", "0") or 0),
        "countOnly": q.get("returncountonly", "false").lower() == "true",
        "recordCount": int(q["resultrecordcount"]) if q.get("resultrecordcount", "").isdigit() else None,
        "where": q.get("where", ""),
    }


def iter_input_files(paths):
    for p in paths:
        if os.path.isdir(p):
            for name in sorted(os.listdir(p)):
                fp = os.path.join(p, name)
                if os.path.isfile(fp) and not os.path.islink(fp):
                    yield fp
        elif os.path.isfile(p):
            yield p
        else:
            log(f"warning: {p} not found")


def load_pages(paths):
    """Parse every input file. Returns dict with per-layer pages and raw records.

    Heritage records are reduced to FOLIO and ATTRIB_VALUE here, so owner names
    and mailing addresses never leave this function.
    """
    out = {
        "pages": collections.defaultdict(dict),  # layer -> offset -> (url, n, exceeded)
        "count": None, "countUrl": None,
        "parcels": {},  # OBJECTID -> attributes
        "wildfire": {}, "foreshore": {},  # OBJECTID-or-seq -> FOLIO
        "heritage": {},  # key -> (FOLIO, ATTRIB_VALUE)
        "skipped": [],
    }
    for fp in iter_input_files(paths):
        try:
            url, payload = read_webarchive(fp)
        except (ValueError, OSError) as exc:
            out["skipped"].append((os.path.basename(fp), str(exc)))
            continue
        info = classify_url(url)
        if info is None:
            out["skipped"].append((os.path.basename(fp), "unrecognised URL " + url[:120]))
            continue
        layer = info["layer"]
        if info["countOnly"]:
            if layer == "parcels" and info["where"].replace(" ", "") == "1=1" and isinstance(payload.get("count"), int):
                out["count"], out["countUrl"] = payload["count"], url
            continue
        feats = payload.get("features")
        if not isinstance(feats, list):
            out["skipped"].append((os.path.basename(fp), "no features"))
            continue
        out["pages"][layer][info["offset"]] = {
            "url": url, "n": len(feats), "exceeded": bool(payload.get("exceededTransferLimit")),
            "recordCount": info["recordCount"],
        }
        for i, f in enumerate(feats):
            a = f.get("attributes") if isinstance(f, dict) else None
            if not isinstance(a, dict):
                continue
            oid = a.get("OBJECTID")
            key = oid if oid is not None else f"{info['offset']}:{i}"
            if layer == "parcels":
                out["parcels"][key] = a
            elif layer in ("wildfire", "foreshore"):
                out[layer][(info["offset"], i) if oid is None else oid] = a.get("FOLIO")
            elif layer == "heritage":
                # Only these two fields. Never copy NAME1, MAILING_ADDRESS or anything else.
                out["heritage"][key] = (a.get("FOLIO"), a.get("ATTRIB_VALUE"))
    return out


# ---------------------------------------------------------------- normalizers

def clean(s):
    if s is None:
        return None
    s = re.sub(r"\s+", " ", str(s)).strip()
    return s or None


def title_case(s):
    """'1385 MARINE DRIVE' -> '1385 Marine Drive'; '14TH STREET' -> '14th Street'."""
    s = clean(s)
    if s is None:
        return None

    def word(w):
        if not w:
            return w
        if w[0].isdigit():
            return w.lower()
        w = w[0].upper() + w[1:].lower()
        w = re.sub(r"^Mc([a-z])", lambda m: "Mc" + m.group(1).upper(), w)
        w = re.sub(r"([-'(/])([a-z])", lambda m: m.group(1) + m.group(2).upper(), w)
        return w

    return " ".join(word(w) for w in s.split(" "))


def sentence_case(s):
    """'MF - APARTMENT BLOCK' -> 'Mf - apartment block' (matches the 25-lot sample)."""
    s = clean(s)
    if s is None:
        return None
    s = s.lower()
    return s[0].upper() + s[1:]


def format_pid(pid):
    if pid is None:
        return None
    digits = re.sub(r"\D", "", str(pid))
    if not digits or len(digits) > 9 or int(digits) == 0:
        return None
    digits = digits.zfill(9)
    return f"{digits[0:3]}-{digits[3:6]}-{digits[6:9]}"


def format_postal(pc):
    pc = clean(pc)
    if pc is None:
        return None
    compact = re.sub(r"\s", "", pc.upper())
    if re.fullmatch(r"[A-Z]\d[A-Z]\d[A-Z]\d", compact):
        return compact[:3] + " " + compact[3:]
    return pc.upper()


def parse_year(raw, as_of_year=2026):
    """Return (year or None, reason). DATE_BUILT comes in many formats.

    Four-digit year anywhere wins ('2006-10', 'JAN 2020', '07-2020', '2004 07').
    A bare two-digit year YY (or YY/MM/DD) is read as 19YY only when YY is
    above the as-of year's last two digits; otherwise it is ambiguous (1925 or
    2025?) and becomes null.
    """
    if raw is None:
        return None, "missing"
    s = str(raw).strip().upper()
    if not s:
        return None, "missing"
    for tok in re.findall(r"(?<!\d)(\d{4})(?!\d)", s):
        y = int(tok)
        if 1850 <= y <= as_of_year + 1:
            return y, "ok"
    m = re.fullmatch(r"(\d{2})(?:/\d{1,2}/\d{1,2})?", s)
    if m:
        yy = int(m.group(1))
        if yy > as_of_year % 100:
            return 1900 + yy, "two-digit"
        return None, "ambiguous two-digit"
    return None, "unparseable"


def folio_parent(folio):
    """'10-0054-001' -> '10-0054'; '05-0698-014-003' -> '05-0698-014'; '10-0054' -> None."""
    if not folio:
        return None
    parts = folio.split("-")
    if len(parts) >= 3 and all(p.isdigit() for p in parts):
        return "-".join(parts[:-1])
    return None


def strata_plan(plan):
    """Normalized strata plan token ('VR840' / 'VAS840' -> 'VAS840') or None."""
    if not plan:
        return None
    m = STRATA_PLAN_RE.match(re.sub(r"\s", "", str(plan).upper()))
    if not m:
        return None
    prefix = "VAS" if m.group(1) == "VR" else m.group(1)
    return prefix + str(int(m.group(2)))


def _pad_folio_parts(parts):
    widths = [2, 4]
    out = []
    for i, p in enumerate(parts):
        if not p.isdigit():
            return None
        w = widths[i] if i < 2 else 3
        if len(p) > w:
            return None
        out.append(p.zfill(w))
    return "-".join(out)


def normalize_overlay_folio(raw):
    """Turn an overlay FOLIO into a list of (kind, key, note) join keys.

    kind is 'folio' or 'plan'. Handles the messy values seen in layers 6/7:
      '03-0229 (REMAINDER)' -> folio 03-0229
      '08-0508 08-058-001'  -> two folios, the second padded to 08-0058-001
      '25-0163-201-04'      -> 25-0163-201-004 (segment padding)
      '25-2854-001/019'     -> range 25-2854-001 .. 25-2854-019
      'VR840' / 'LMS436'    -> strata plan VAS840 / LMS436
    Anything else (e.g. 'park bcp7540', a subdivision plan) yields an 'other' key
    that never matches.
    """
    s = clean(raw)
    if s is None:
        return []
    s = re.sub(r"\(.*?\)", " ", s.upper()).strip()
    keys = []
    for tok in s.split():
        plan = strata_plan(tok)
        if plan:
            keys.append(("plan", plan, "plan" if tok == plan else "strata plan VR->VAS"))
            continue
        parts = tok.split("-")
        if len(parts) >= 2 and "/" in parts[-1]:
            lo, _, hi = parts[-1].partition("/")
            if lo.isdigit() and hi.isdigit():
                a, b = int(lo), int(hi)
                rng = range(a, b + 1) if 0 < b - a <= 500 else [a, b]
                for n in rng:
                    f = _pad_folio_parts(parts[:-1] + [str(n)])
                    if f:
                        keys.append(("folio", f, "range"))
                continue
        f = _pad_folio_parts(parts) if len(parts) >= 2 else None
        if f:
            keys.append(("folio", f, "ok" if f == tok else "padded"))
        else:
            keys.append(("other", tok, "unrecognised"))
    return keys


# ---------------------------------------------------------------- build

def natural_key(s):
    return [(0, int(t), "") if t.isdigit() else (1, 0, t) for t in re.findall(r"\d+|\D+", s or "")]


def group_key(a):
    """Identity of a parcel record: FOLIO+UNIT, else PID+UNIT, else address+UNIT."""
    unit = clean(a.get("UNIT"))
    folio = clean(a.get("FOLIO"))
    if folio:
        return ("folio", folio, unit)
    pid = format_pid(a.get("PID"))
    if pid:
        return ("pid", pid, unit)
    return ("addr", a.get("HOUSE"), clean(a.get("STREET")), unit)


def build(raw, as_of_year=2026):
    """Turn parsed pages into (rows, stats). rows are dicts with FIELDS keys."""
    stats = collections.OrderedDict()
    recs = [raw["parcels"][k] for k in sorted(raw["parcels"], key=lambda k: (str(type(k)), k))]
    stats["rawRecords"] = len(recs)

    groups = collections.OrderedDict()
    for a in recs:
        groups.setdefault(group_key(a), []).append(a)
    stats["parcelGroups"] = len(groups)
    stats["groupsByKeyType"] = dict(collections.Counter(k[0] for k in groups))

    # Duplicate analysis
    dup = collections.Counter()
    for g in groups.values():
        if len(g) == 1:
            continue
        pieces = {(clean(a.get("ZONING_DESIGNATION")), round(a.get("Shape.STArea()") or 0, 1)) for a in g}
        if len(pieces) == 1:
            dup["identicalCopies"] += 1
        elif len({p[0] for p in pieces}) > 1:
            dup["splitZoned"] += 1
        else:
            dup["multiPart"] += 1
    stats["duplicateGroups"] = dict(dup)
    stats["duplicateRecordsMerged"] = len(recs) - len(groups)

    excluded = collections.Counter()
    year_reasons = collections.Counter()
    postal_odd = collections.Counter()
    rows = []
    for key, g in groups.items():
        a0 = g[0]
        house = a0.get("HOUSE")
        street = clean(a0.get("STREET"))
        unit = clean(a0.get("UNIT"))
        if unit and unit.upper() in NON_ADDRESS_UNITS:
            excluded["unit " + unit.upper()] += 1
            continue
        if not isinstance(house, (int, float)) or house <= 0 or not street or street == "0":
            excluded["no HOUSE/STREET"] += 1
            continue

        # Zones: one record per zone piece; order by total area desc then name.
        zarea = collections.OrderedDict()
        seen_piece = set()
        area_total = 0.0
        for a in g:
            z = clean(a.get("ZONING_DESIGNATION"))
            ar = a.get("Shape.STArea()") or 0
            piece = (z, round(ar, 1))
            if piece in seen_piece:
                continue
            seen_piece.add(piece)
            area_total += ar
            if z:
                zarea[z] = zarea.get(z, 0) + ar
        zones = sorted(zarea, key=lambda z: (-zarea[z], z))
        by_zone = {}
        for a in g:
            by_zone.setdefault(clean(a.get("ZONING_DESIGNATION")), a)
        zone_recs = [by_zone[z] for z in zones] or [a0]
        names = []
        for a in zone_recs:
            n = clean(a.get("CLASS"))
            if n:
                n = n.replace("Commerical", "Commercial")
                if n not in names:
                    names.append(n)
        first = lambda f: next((clean(a.get(f)) for a in zone_recs if clean(a.get(f))), None)  # noqa: E731

        built, why = parse_year(a0.get("DATE_BUILT"), as_of_year)
        year_reasons[why] += 1
        postal = format_postal(a0.get("POSTAL_CODE"))
        if postal and not re.fullmatch(r"[A-Z]\d[A-Z] \d[A-Z]\d", postal):
            postal_odd[postal] += 1

        folio = clean(a0.get("FOLIO"))
        plan = clean(a0.get("PLAN_NUMBER"))
        legal = clean(a0.get("LEGAL_LONG1"))
        is_strata = bool(strata_plan(plan)) or bool(legal and "STRATA LOT" in legal.upper())
        rows.append({
            "addr": f"{int(house)} {title_case(street)}",
            "unit": unit,
            "pid": format_pid(a0.get("PID")),
            "folio": folio,
            "zone": "/".join(zones) or None,
            "zoneName": " / ".join(names) or None,
            "zoneBylawUrl": first("ZONING_BYLAW_URL"),
            "lotAreaM2": round(area_total) if area_total else None,
            "built": built,
            "isStrata": is_strata,
            "wildfire": False,
            "foreshoreDpa": False,
            "heritage": False,
            "heritageStatus": None,
            "use": sentence_case(a0.get("ACTUAL_USE_CODE_DESC")),
            "neighbourhood": title_case(a0.get("NEIGHBOURHOOD_DESC")),
            "ocpDesignation": first("LAND_USE_DESIGNATION"),
            "legal": legal,
            "postalCode": postal,
            "_plan": strata_plan(plan) if is_strata else None,
            "_gis": sorted({a.get("GIS_ID") for a in g if a.get("GIS_ID") is not None}),
            "_enriched": False,
            "_house": int(house),
            "_street": title_case(street),
        })
    # ---- address-only records: no FOLIO, no PID, no zoning. They are District
    # address points that share a polygon (GIS_ID) with an assessed record, so
    # lot-level fields (zoning, OCP) come from that polygon.
    poly = {}
    poly_keys = collections.defaultdict(set)
    for a in recs:
        gid = a.get("GIS_ID")
        if gid is None:
            continue
        if clean(a.get("ZONING_DESIGNATION")) and gid not in poly:
            poly[gid] = a
        f = clean(a.get("FOLIO"))
        if f:
            poly_keys[gid].add(("folio", f))
            if strata_plan(a.get("PLAN_NUMBER")) or "STRATA LOT" in (clean(a.get("LEGAL_LONG1")) or "").upper():
                par = folio_parent(f)
                if par:
                    poly_keys[gid].add(("folio", par))
                poly_keys[gid].add(("plan", strata_plan(a.get("PLAN_NUMBER")) or ""))
    enriched = 0
    for r in rows:
        if r["folio"] or r["zone"]:
            continue
        src = next((poly[gid] for gid in r["_gis"] if gid in poly), None)
        if src is None:
            continue
        r["zone"] = clean(src.get("ZONING_DESIGNATION"))
        n = clean(src.get("CLASS"))
        r["zoneName"] = n.replace("Commerical", "Commercial") if n else None
        r["zoneBylawUrl"] = clean(src.get("ZONING_BYLAW_URL"))
        r["ocpDesignation"] = r["ocpDesignation"] or clean(src.get("LAND_USE_DESIGNATION"))
        if r["unit"] and (strata_plan(src.get("PLAN_NUMBER")) or "STRATA LOT" in (clean(src.get("LEGAL_LONG1")) or "").upper()):
            r["isStrata"] = True
        r["_enriched"] = True
        enriched += 1
    stats["addressOnlyEnrichedFromPolygon"] = enriched

    # A folio-less row whose address+unit also belongs to a row with a folio is
    # an older or unlinked record of the same place; drop it.
    with_folio = {(r["addr"], r["unit"]) for r in rows if r["folio"]}
    before = len(rows)
    rows = [r for r in rows if r["folio"] or (r["addr"], r["unit"]) not in with_folio]
    excluded["folio-less duplicate of an assessed address"] = before - len(rows)
    stats["excluded"] = dict(sorted(excluded.items()))
    stats["builtParse"] = dict(year_reasons)
    stats["postalCodeOdd"] = dict(postal_odd)

    # ---- overlays
    joins = collections.OrderedDict()
    by_key = collections.defaultdict(list)
    for i, r in enumerate(rows):
        r["_keys"] = []
        if r["folio"]:
            r["_keys"].append((("folio", r["folio"]), "exact"))
            par = folio_parent(r["folio"]) if r["isStrata"] else None
            if par:
                r["_keys"].append((("folio", par), "strata parent folio"))
        if r["_plan"]:
            r["_keys"].append((("plan", r["_plan"]), "strata plan"))
        if not r["folio"]:
            for gid in r["_gis"]:
                for k in sorted(poly_keys.get(gid, ())):
                    if k[1]:
                        r["_keys"].append((k, "same polygon"))
        for k, how in r["_keys"]:
            by_key[k].append((i, how))

    # Every join key that exists anywhere in the loaded parcel records, including
    # records excluded from the address rows; used to explain unmatched folios.
    raw_keys = set()
    for a in recs:
        f = clean(a.get("FOLIO"))
        if f:
            raw_keys.add(("folio", f))
            if folio_parent(f):
                raw_keys.add(("folio", folio_parent(f)))
        sp = strata_plan(a.get("PLAN_NUMBER"))
        if sp:
            raw_keys.add(("plan", sp))

    def apply(name, folios, setter):
        distinct = sorted({clean(f) for f in folios if clean(f)})
        res = {"records": len(folios), "nullFolio": sum(1 for f in folios if not clean(f)),
               "distinctFolios": len(distinct), "matched": 0, "unmatched": [],
               "normalized": collections.Counter(), "rowsFlagged": 0, "rowsByRule": collections.Counter(),
               "unmatchedReason": collections.Counter()}
        flagged = {}
        for f in distinct:
            keys = normalize_overlay_folio(f)
            hit = False
            for kind, k, note in keys:
                if note != "ok" and note != "plan":
                    res["normalized"][note] += 1
                for i, how in by_key.get((kind, k), []):
                    hit = True
                    if i not in flagged or RULE_ORDER.index(how) < RULE_ORDER.index(flagged[i]):
                        flagged[i] = how
                    setter(rows[i], f)
            if hit:
                res["matched"] += 1
            else:
                res["unmatched"].append(f)
                if any((kind, k) in raw_keys for kind, k, _ in keys):
                    res["unmatchedReason"]["in loaded parcels, but not an address row"] += 1
                elif all(kind == "other" for kind, _, _ in keys):
                    res["unmatchedReason"]["not a folio or strata plan"] += 1
                else:
                    res["unmatchedReason"]["not in loaded parcel pages"] += 1
        res["rowsFlagged"] = len(flagged)
        res["rowsByRule"] = dict(collections.Counter(flagged.values()))
        res["normalized"] = dict(res["normalized"])
        res["unmatchedReason"] = dict(res["unmatchedReason"])
        res["hitRate"] = round(res["matched"] / res["distinctFolios"], 4) if res["distinctFolios"] else None
        joins[name] = res

    def set_flag(field):
        def s(r, _f):
            r[field] = True
        return s

    apply("wildfire", list(raw["wildfire"].values()), set_flag("wildfire"))
    apply("foreshore", list(raw["foreshore"].values()), set_flag("foreshoreDpa"))

    # Heritage: one status per folio; if a folio has several, keep the strongest.
    her = {}
    conflicts = 0
    for folio, status in raw["heritage"].values():
        f = clean(folio)
        st = clean(status)
        st = st.upper() if st else None
        if not f or st not in HERITAGE_RANK:
            continue
        if f in her and her[f] != st:
            conflicts += 1
            if HERITAGE_RANK.index(st) >= HERITAGE_RANK.index(her[f]):
                continue
        her[f] = st

    def set_heritage(r, f):
        st = her[f]
        cur = r["heritageStatus"]
        cur_raw = next((k for k, v in HERITAGE_LABEL.items() if v == cur), None)
        if cur_raw is None or HERITAGE_RANK.index(st) < HERITAGE_RANK.index(cur_raw):
            r["heritageStatus"] = HERITAGE_LABEL[st]
            r["heritage"] = st in HERITAGE_TRUE

    apply("heritage", [f for f, _ in raw["heritage"].values()], set_heritage)
    joins["heritage"]["statusConflicts"] = conflicts
    joins["heritage"]["statusCounts"] = dict(collections.Counter(
        (s or "").upper() for _, s in raw["heritage"].values()))
    stats["joins"] = joins
    stats["rowsWithoutFolio"] = sum(1 for r in rows if not r["folio"])
    stats["rowsWithoutFolioJoinable"] = sum(1 for r in rows if not r["folio"] and r["_keys"])

    # ---- address-level stats
    rows.sort(key=lambda r: (r["_street"], r["_house"], natural_key(r["unit"] or ""), r["folio"] or "", r["pid"] or ""))
    addr_parcels = collections.Counter((r["addr"], r["unit"]) for r in rows)
    stats["addressesWithSeveralParcels"] = sum(1 for v in addr_parcels.values() if v > 1)
    stats["addressesWithSeveralParcelsExamples"] = [
        f"{a}{' unit ' + u if u else ''}" for (a, u), v in addr_parcels.items() if v > 1][:15]
    lot_addrs = collections.defaultdict(set)
    for r in rows:
        if r["folio"]:
            lot = folio_parent(r["folio"]) if r["isStrata"] and r["unit"] else r["folio"]
            lot_addrs[lot or r["folio"]].add(r["addr"])
    multi = {k: v for k, v in lot_addrs.items() if len(v) > 1}
    stats["multiAddressLots"] = len(multi)
    stats["multiAddressLotsExamples"] = [f"{k}: {', '.join(sorted(v)[:4])}" for k, v in sorted(multi.items())[:10]]
    stats["splitZonedRows"] = sum(1 for r in rows if r["zone"] and "/" in r["zone"])
    stats["splitZonedExamples"] = [f"{r['addr']} ({r['folio']}): {r['zone']}" for r in rows if r["zone"] and "/" in r["zone"]][:10]
    stats["builtNull"] = sum(1 for r in rows if r["built"] is None)
    stats["strataRows"] = sum(1 for r in rows if r["isStrata"])
    stats["rowsWithUnit"] = sum(1 for r in rows if r["unit"])
    stats["rowsWithoutPid"] = sum(1 for r in rows if not r["pid"])
    stats["rows"] = len(rows)
    return rows, stats


# ---------------------------------------------------------------- output

def offsets_status(raw):
    pages = raw["pages"].get("parcels", {})
    present = sorted(pages)
    size = max([p["recordCount"] for p in pages.values() if p.get("recordCount")] or [PAGE_SIZE])
    total = raw["count"]
    if total is None and pages:
        last = [o for o, p in pages.items() if not p["exceeded"]]
        total = (max(last) + pages[max(last)]["n"]) if last else None
    expected = list(range(0, total, size)) if total else present
    missing = [o for o in expected if o not in pages]
    short = [o for o in present if pages[o]["n"] < size and o + pages[o]["n"] < (total or 0)]
    return {"expectedTotal": total, "pageSize": size, "present": present, "missing": missing,
            "shortPages": short, "complete": not missing and not short}


def encode(rows):
    lookups = {f: sorted({r[f] for r in rows if r[f] is not None}) for f in LOOKUP_FIELDS}
    index = {f: {v: i for i, v in enumerate(vals)} for f, vals in lookups.items()}
    out_rows = []
    for r in rows:
        row = []
        for f in FIELDS:
            v = r[f]
            if f in index and v is not None:
                v = index[f][v]
            elif f in BOOLEAN_FIELDS and v is not None:
                v = 1 if v else 0
            row.append(v)
        out_rows.append(row)
    return lookups, out_rows


def dumps(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"), sort_keys=False)


def write_if_changed(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    data = text.encode("utf-8")
    try:
        with open(path, "rb") as fh:
            if fh.read() == data:
                return
    except FileNotFoundError:
        pass
    tmp = path + ".tmp"
    with open(tmp, "wb") as fh:
        fh.write(data)
    os.replace(tmp, path)


def size_info(text):
    b = text.encode("utf-8")
    return {"bytes": len(b), "gzipBytes": len(gzip.compress(b, 9, mtime=0))}


def build_outputs(raw, as_of):
    as_of_year = int(as_of[:4])
    rows, stats = build(raw, as_of_year)
    lookups, enc_rows = encode(rows)
    parcels = {
        "format": "dwv-parcels/columnar-1",
        "dataAsOf": as_of,
        "fields": FIELDS,
        "lookups": lookups,
        "booleans": BOOLEAN_FIELDS,
        "constants": CONSTANTS,
        "rows": enc_rows,
    }
    streets = sorted({r["_street"] for r in rows})
    sidx = {s: i for i, s in enumerate(streets)}
    index = {
        "format": "dwv-address-index/1",
        "dataAsOf": as_of,
        "note": "rows[i] = [house, streetIndex, unit] and describes parcels.json rows[i]. Label: house + ' ' + streets[streetIndex].",
        "streets": streets,
        "rows": [[r["_house"], sidx[r["_street"]], r["unit"]] for r in rows],
    }
    parcels_txt = dumps(parcels) + "\n"
    index_txt = dumps(index) + "\n"
    offs = offsets_status(raw)
    sources = {}
    for layer, pages in sorted(raw["pages"].items()):
        sources[layer] = {
            "layer": BASE + "/" + LAYERS[layer],
            "pages": [{"offset": o, "records": p["n"], "url": p["url"]} for o, p in sorted(pages.items())],
        }
    if raw["countUrl"]:
        sources.setdefault("parcels", {"layer": BASE + "/" + LAYERS["parcels"], "pages": []})["countUrl"] = raw["countUrl"]
    joins_meta = {k: {kk: vv for kk, vv in v.items() if kk != "unmatched"} | {"unmatchedCount": len(v["unmatched"])}
                  for k, v in stats["joins"].items()}
    meta = {
        "dataAsOf": as_of,
        "title": "West Vancouver parcel snapshot for the permit application form",
        "generatedBy": "scripts/build-parcels.py",
        "complete": offs["complete"],
        "parcelOffsets": offs,
        "counts": {
            "rawParcelRecords": stats["rawRecords"],
            "parcelGroups": stats["parcelGroups"],
            "addressRows": stats["rows"],
            "strataRows": stats["strataRows"],
            "excluded": stats["excluded"],
            "wildfireRecords": len(raw["wildfire"]),
            "foreshoreRecords": len(raw["foreshore"]),
            "heritageRecords": len(raw["heritage"]),
        },
        "joins": joins_meta,
        "sources": sources,
        "files": {"parcels.json": size_info(parcels_txt), "address-index.json": size_info(index_txt)},
        "privacy": "No owner names or mailing addresses. Only FOLIO and ATTRIB_VALUE are read from the Heritage Status layer.",
        "fieldNotes": {
            "addr": "HOUSE + STREET, title-cased. Unit is separate.",
            "unit": "UNIT from the parcel layer (strata or rental unit), null for whole lots.",
            "isStrata": "Strata plan (VAS/LMS/BCS/EPS) or legal description says STRATA LOT.",
            "lotAreaM2": "Sum of distinct polygon pieces (Shape.STArea()), rounded. For strata units this is the whole strata lot, not the unit.",
            "zone": "Split-zoned lots join codes with '/', largest piece first. Address-only records (no FOLIO or PID) take zoning from the polygon (GIS_ID) they share with an assessed record.",
            "pid/folio/legal": "null for District address points not linked to an assessment record; the form should ask the applicant for PID in that case.",
            "built": "Year from DATE_BUILT; null when missing, unparseable or an ambiguous two-digit year.",
            "wildfire": "Folio (or its strata parent folio, or its strata plan) listed in Planning layer 6.",
            "foreshoreDpa": "Same rule against Planning layer 7.",
            "heritage": "True for Registered, Designated or Designated & HRA in Planning layer 1; Support and Nominated only in heritageStatus.",
            "nestingSiteBuffer": "null: unknown. Needs a spatial join with Environment layer 3, which these saves do not include.",
            "watercourse": "null: no watercourse layer is published.",
            "lot": "Not stored; display string is derived client-side from lotAreaM2.",
            "dpArea/dpAreas": "Not stored; derive from wildfire and foreshoreDpa.",
        },
    }
    meta_txt = json.dumps(meta, ensure_ascii=False, indent=1) + "\n"
    return {"parcels": parcels_txt, "index": index_txt, "meta": meta_txt}, rows, stats, offs, meta


def pct(n, d):
    return f"{(100 * n / d):.1f}%" if d else "n/a"


def render_report(stats, offs, meta, raw):
    j = stats["joins"]
    L = []
    w = L.append
    w("# Parcel data quality report")
    w("")
    w(f"Generated by `scripts/build-parcels.py` for data as of {meta['dataAsOf']}. Re-running the script rewrites this file.")
    w("")
    w("## Coverage")
    w("")
    w(f"- Parcel layer total (count-only page): **{offs['expectedTotal']}** records, fetched in pages of {offs['pageSize']}.")
    w(f"- Offsets present: {', '.join(map(str, offs['present'])) or 'none'}.")
    if offs["missing"]:
        w(f"- **Offsets missing: {', '.join(map(str, offs['missing']))}.** Save `resultOffset=<n>` pages for these and re-run; nothing else needs to change.")
    else:
        w("- No offsets missing.")
    if offs["shortPages"]:
        w(f"- Pages with fewer records than expected: {offs['shortPages']}.")
    w(f"- Raw parcel records read: {stats['rawRecords']} ({pct(stats['rawRecords'], offs['expectedTotal'] or 0)} of the layer).")
    w(f"- Overlay records: wildfire {meta['counts']['wildfireRecords']}, foreshore {meta['counts']['foreshoreRecords']}, heritage {meta['counts']['heritageRecords']}.")
    if raw["skipped"]:
        w(f"- Files skipped: {len(raw['skipped'])} ({'; '.join(f'{a}: {b}' for a, b in raw['skipped'][:5])}).")
    w("")
    w("## Records to address rows")
    w("")
    w(f"- Parcel groups after merging by FOLIO+UNIT (fallback PID+UNIT, then address+UNIT): **{stats['parcelGroups']}** (key types {stats['groupsByKeyType']}).")
    w(f"- Duplicate records merged: {stats['duplicateRecordsMerged']} across {sum(stats['duplicateGroups'].values())} groups: {stats['duplicateGroups']}.")
    w("  - identicalCopies: same polygon repeated; counted once.")
    w("  - splitZoned: one record per zone piece; zones joined with '/', areas summed.")
    w("  - multiPart: several polygons with the same zone (e.g. a strata on two lots); areas summed.")
    w(f"- Excluded (not a real address): {stats['excluded']}. 'no HOUSE/STREET' means HOUSE is null or 0 or STREET is empty (roads, parks, rights of way, unaddressed lots). Units PARK, TRA, COMMON and F/S (foreshore leases) are pieces of land rather than addresses.")
    w(f"- **Address rows written: {stats['rows']}** ({stats['strataRows']} strata, {stats['rowsWithUnit']} with a unit).")
    w(f"- Rows without FOLIO: {stats['rowsWithoutFolio']} (of which {stats['rowsWithoutFolioJoinable']} can still join overlays through their strata plan or polygon; {stats['addressOnlyEnrichedFromPolygon']} address-only records took zoning and OCP from the polygon (GIS_ID) they share with an assessed record). Rows without PID: {stats['rowsWithoutPid']}.")
    w(f"- Addresses (addr+unit) that map to more than one parcel: {stats['addressesWithSeveralParcels']}. Examples: {'; '.join(stats['addressesWithSeveralParcelsExamples'][:8]) or 'none'}. The form should let the user pick by PID or legal description when this happens.")
    w(f"- Multi-address lots (one folio, or one strata parent folio, with several civic addresses): {stats['multiAddressLots']}. Examples: {'; '.join(stats['multiAddressLotsExamples'][:5]) or 'none'}.")
    w(f"- Split-zoned rows: {stats['splitZonedRows']}. Examples: {'; '.join(stats['splitZonedExamples'][:5]) or 'none'}.")
    w(f"- Year built null: **{stats['builtNull']}** ({pct(stats['builtNull'], stats['rows'])}). Parse outcomes: {stats['builtParse']}. Two-digit years above the current year's two digits are read as 19YY; 00-26 are ambiguous and left null.")
    if stats["postalCodeOdd"]:
        w(f"- Postal codes not in A1A 1A1 form (kept as given): {stats['postalCodeOdd']}.")
    w("")
    w("## Overlay joins")
    w("")
    w("Overlays are matched on FOLIO. Folios are `RR-NNNN` (roll), optionally followed by `-SSS` segments. Strata units carry one more segment than the lot they sit on: `10-0054-001` is unit 1 on lot `10-0054`, and `05-0698-014-003` is strata lot 3 on `05-0698-014`. The overlay layers usually list the parent lot (one polygon per lot), sometimes the unit, and sometimes only the strata plan number (`VR840`, `LMS436`; VR is the old spelling of VAS).")
    w("")
    w("Rules, in order, for each address row:")
    w("1. exact folio;")
    w("2. if the row is strata, its parent folio (drop the last segment);")
    w("3. if the row is strata, its strata plan (`VRnnn` normalized to `VASnnn`). This also covers strata units whose FOLIO is null in the parcel layer;")
    w("4. if the row has no FOLIO, the folios (and strata parents and plans) of other records on the same polygon (`GIS_ID`). Every record on one GIS_ID has identical geometry, so a lot-level overlay applies to all of them.")
    w("")
    w("The parent rule is not applied to non-strata lots, because `05-0698` and `05-0698-002` are different lots. Overlay values are cleaned first: `(REMAINDER)` dropped, short segments zero-padded (`10-424-001` → `10-0424-001`), `a/b` on the last segment expanded as a range, two folios in one value split.")
    w("")
    w("| Layer | Records | Null FOLIO | Distinct folios | Matched | Hit rate | Rows flagged | Rows by rule |")
    w("|---|---|---|---|---|---|---|---|")
    for name in ("wildfire", "foreshore", "heritage"):
        r = j[name]
        w(f"| {name} | {r['records']} | {r['nullFolio']} | {r['distinctFolios']} | {r['matched']} | {pct(r['matched'], r['distinctFolios'])} | {r['rowsFlagged']} | {r['rowsByRule']} |")
    w("")
    for name in ("wildfire", "foreshore", "heritage"):
        r = j[name]
        w(f"**{name}**: {len(r['unmatched'])} overlay folios matched no address row: {r['unmatchedReason'] or 'none'}. Values cleaned: {r['normalized'] or 'none'}.")
        if r["unmatched"]:
            sample = ", ".join(f"`{x}`" for x in r["unmatched"][:40])
            w(f"First {min(40, len(r['unmatched']))}: {sample}{' …' if len(r['unmatched']) > 40 else ''}")
        w("")
    w(f"Heritage statuses in the layer: {j['heritage']['statusCounts']}; folios with conflicting statuses: {j['heritage']['statusConflicts']} (strongest kept).")
    w("")
    w("The 25-lot sample (`data/parcels-sample.json`) joined on exact folio only, so a strata lot there can show wildfire or foreshore false where this snapshot shows true through its parent folio or strata plan (for example a bare-land strata lot whose parent lot is listed in the wildfire DPA).")
    w("")
    w("Why overlay folios go unmatched:")
    if offs["missing"]:
        w(f"- The parcel pages at offsets {', '.join(map(str, offs['missing']))} are not saved yet (about {pct((offs['expectedTotal'] or 0) - stats['rawRecords'], offs['expectedTotal'] or 0)} of the layer). Most unmatched folios should match once they are added.")
    w("- The lot has no civic address (parks, utility lots, unaddressed acreage), so it is excluded from the address rows even though it exists in the parcel layer.")
    w("- Retired or historical folios, and free-text values (e.g. `PARK BCP7540`).")
    w("")
    w("## Known gaps")
    w("")
    w("- `nestingSiteBuffer` is null (unknown) for every row: it needs a spatial join with Environment layer 3; these saves have no geometry.")
    w("- No lat/lng: the parcel pages were saved with `returnGeometry=false`.")
    w("- `lotAreaM2` for strata units is the area of the whole strata lot, not the unit.")
    w("- `watercourse` stays null (no layer published).")
    w("")
    w("## Output sizes")
    w("")
    for f, s in meta["files"].items():
        w(f"- `data/{f}`: {s['bytes']:,} bytes, {s['gzipBytes']:,} gzipped.")
    w("")
    w("`parcels.json` is columnar: `fields` names each column, columns listed in `lookups` hold an index into that list, `booleans` are 0/1, and `constants` apply to every row. `address-index.json` rows line up one-to-one with `parcels.json` rows. Splitting is not needed at this size: load the index for autocomplete first, then fetch `parcels.json` once (in the background, or when an address is picked). Revisit if geometry or lat/lng is added.")
    w("")
    return "\n".join(L)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("inputs", nargs="+", help="directories or files with .webarchive saves")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data"))
    ap.add_argument("--report", default=None, help="write the markdown data quality report here")
    ap.add_argument("--as-of", default="2026-12-06", help="dataAsOf date (YYYY-MM-DD)")
    args = ap.parse_args(argv)
    if not re.fullmatch(r"\d{4}-\d\d-\d\d", args.as_of):
        ap.error("--as-of must be YYYY-MM-DD")

    raw = load_pages(args.inputs)
    if not raw["parcels"]:
        log("error: no parcel pages found")
        return 1
    texts, rows, stats, offs, meta = build_outputs(raw, args.as_of)
    out = os.path.normpath(args.out)
    write_if_changed(os.path.join(out, "parcels.json"), texts["parcels"])
    write_if_changed(os.path.join(out, "address-index.json"), texts["index"])
    write_if_changed(os.path.join(out, "parcels-meta.json"), texts["meta"])
    if args.report:
        write_if_changed(args.report, render_report(stats, offs, meta, raw))
    for f, s in meta["files"].items():
        log(f"{f}: {s['bytes']:,} bytes ({s['gzipBytes']:,} gzip)")
    log(f"rows {stats['rows']}; offsets missing {offs['missing']}; skipped files {len(raw['skipped'])}")
    for name, r in stats["joins"].items():
        log(f"{name}: {r['matched']}/{r['distinctFolios']} folios matched, {r['rowsFlagged']} rows flagged")
    return 0


if __name__ == "__main__":
    sys.exit(main())
