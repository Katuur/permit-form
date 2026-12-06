"""Tests for scripts/build-parcels.py.

Run from the repo root:  python3 -I -m unittest discover -s scripts/tests -v
"""

import importlib.util
import json
import os
import shutil
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import fixtures  # noqa: E402

_spec = importlib.util.spec_from_file_location("build_parcels", os.path.join(HERE, "..", "build-parcels.py"))
bp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(bp)


def decode(parcels):
    out = []
    for row in parcels["rows"]:
        o = dict(parcels["constants"])
        for f, v in zip(parcels["fields"], row):
            if f in parcels["lookups"] and v is not None:
                v = parcels["lookups"][f][v]
            if f in parcels["booleans"] and v is not None:
                v = v == 1
            o[f] = v
        out.append(o)
    return out


class Normalizers(unittest.TestCase):
    def test_parse_year(self):
        cases = {
            "2006-10": 2006, "2003": 2003, "JAN 2020": 2020, "07-2020": 2020, "2004 07": 2004,
            "SEP 17, 2018": 2018, "2006/-10": 2006, "1953-//": 1953, "98/01/06": 1998, "87": 1987,
            "25": None, "880": None, "90043": None, None: None, "": None,
        }
        for raw, want in cases.items():
            self.assertEqual(bp.parse_year(raw, 2026)[0], want, raw)
        self.assertEqual(bp.parse_year("25", 2026)[1], "ambiguous two-digit")

    def test_pid(self):
        self.assertEqual(bp.format_pid("11305037"), "011-305-037")
        self.assertEqual(bp.format_pid("006-278-167"), "006-278-167")
        self.assertIsNone(bp.format_pid(None))
        self.assertIsNone(bp.format_pid("0"))

    def test_title_case(self):
        self.assertEqual(bp.title_case("1385 MARINE DRIVE "), "1385 Marine Drive")
        self.assertEqual(bp.title_case("14TH STREET"), "14th Street")
        self.assertEqual(bp.title_case("MCKECHNIE AVENUE"), "McKechnie Avenue")
        self.assertEqual(bp.title_case("O'HARA LANE"), "O'Hara Lane")

    def test_sentence_case_and_postal(self):
        self.assertEqual(bp.sentence_case("MF - APARTMENT BLOCK"), "Mf - apartment block")
        self.assertEqual(bp.format_postal("v7v4g8"), "V7V 4G8")
        self.assertEqual(bp.format_postal("V72 3J9"), "V72 3J9")

    def test_folio_parent(self):
        self.assertEqual(bp.folio_parent("10-0054-001"), "10-0054")
        self.assertEqual(bp.folio_parent("05-0698-014-003"), "05-0698-014")
        self.assertIsNone(bp.folio_parent("10-0054"))

    def test_overlay_folio(self):
        n = lambda s: [(k, v) for k, v, _ in bp.normalize_overlay_folio(s)]  # noqa: E731
        self.assertEqual(n("03-0229 (REMAINDER)"), [("folio", "03-0229")])
        self.assertEqual(n("10-424-001"), [("folio", "10-0424-001")])
        self.assertEqual(n("25-0163-201-04"), [("folio", "25-0163-201-004")])
        self.assertEqual(n("08-0508 08-058-001"), [("folio", "08-0508"), ("folio", "08-0058-001")])
        self.assertEqual(n("VR840"), [("plan", "VAS840")])
        self.assertEqual(n("LMS436"), [("plan", "LMS436")])
        self.assertEqual(len(n("25-2854-001/019")), 19)
        self.assertEqual(n("park bcp7540")[0][0], "other")
        self.assertEqual(n(None), [])

    def test_classify_url(self):
        info = bp.classify_url(fixtures.page_url(fixtures.PARCELS, 4000, 2000))
        self.assertEqual((info["layer"], info["offset"], info["recordCount"]), ("parcels", 4000, 2000))
        self.assertIsNone(bp.classify_url("https://evil.invalid/server/rest/services/Cadastral/"
                                          "PublishedService_ParcelsExternal/MapServer/0/query?f=json"))


class Pipeline(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.inp = os.path.join(self.tmp, "in")
        self.out = os.path.join(self.tmp, "out")
        self.report = os.path.join(self.tmp, "report.md")
        os.makedirs(self.inp)
        fixtures.write_inputs(self.inp)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def run_build(self):
        rc = bp.main([self.inp, "--out", self.out, "--report", self.report, "--as-of", "2026-12-06"])
        self.assertEqual(rc, 0)
        with open(os.path.join(self.out, "parcels.json")) as fh:
            parcels = json.load(fh)
        with open(os.path.join(self.out, "parcels-meta.json")) as fh:
            meta = json.load(fh)
        with open(os.path.join(self.out, "address-index.json")) as fh:
            index = json.load(fh)
        return parcels, meta, index

    def rows(self):
        parcels, _, _ = self.run_build()
        return {(r["addr"], r["unit"]): r for r in decode(parcels)}

    def test_address_rows_and_exclusions(self):
        rows = self.rows()
        self.assertIn(("1835 Esquimalt Avenue", None), rows)
        # Park, foreshore lease (F/S) are not addresses.
        self.assertFalse(any(a.endswith("Park") for a, _ in rows))
        self.assertNotIn(("3330 Radcliffe Avenue", "F/S"), rows)
        self.assertEqual(len(rows), 8)

    def test_dedupe_and_split_zone(self):
        rows = self.rows()
        r = rows[("1835 Esquimalt Avenue", None)]
        self.assertEqual(r["lotAreaM2"], 700)  # identical copy counted once
        self.assertEqual(r["pid"], "011-305-037")
        self.assertEqual(r["built"], 2006)
        r = rows[("1068 Inglewood Avenue", None)]
        self.assertEqual(r["zone"], "RS5/PA2")
        self.assertEqual(r["zoneName"], "Single Family Residential / Institutional Use")
        self.assertEqual(r["lotAreaM2"], 1911)
        self.assertEqual(r["built"], 1916)

    def test_normalization(self):
        rows = self.rows()
        r = rows[("2443 Marine Drive", None)]
        self.assertEqual(r["zoneName"], "Commercial")
        self.assertEqual(r["built"], 1987)
        self.assertIsNone(rows[("14 14th Street", None)]["built"])  # '25' is ambiguous
        self.assertEqual(rows[("1835 Esquimalt Avenue", None)]["use"], "Single family dwelling")
        self.assertIsNone(rows[("1835 Esquimalt Avenue", None)]["nestingSiteBuffer"])

    def test_strata_and_overlay_joins(self):
        rows = self.rows()
        u203 = rows[("150 24th Street", "203")]
        self.assertTrue(u203["isStrata"])
        self.assertTrue(u203["foreshoreDpa"])  # via strata plan VR840 -> VAS840
        self.assertEqual(u203["heritageStatus"], "Designated & HRA")  # via strata parent folio 06-0290
        self.assertTrue(u203["heritage"])
        ph1 = rows[("2210 Chippendale Road", "PH 1")]
        self.assertTrue(ph1["wildfire"])  # parent folio 24-0810-221
        self.assertTrue(rows[("14 14th Street", None)]["foreshoreDpa"])  # '(REMAINDER)' stripped
        self.assertFalse(rows[("2443 Marine Drive", None)]["wildfire"])
        r = rows[("1068 Inglewood Avenue", None)]
        self.assertEqual((r["heritage"], r["heritageStatus"]), (False, "Support"))
        r = rows[("1835 Esquimalt Avenue", None)]
        self.assertEqual((r["heritage"], r["heritageStatus"]), (True, "Registered"))

    def test_address_only_record_enriched_from_polygon(self):
        rows = self.rows()
        r = rows[("150 24th Street", "305")]
        self.assertIsNone(r["folio"])
        self.assertEqual(r["zone"], "RM1")
        self.assertTrue(r["isStrata"])
        self.assertTrue(r["foreshoreDpa"])  # same polygon as VAS840 units

    def test_meta_offsets_and_join_counts(self):
        _, meta, _ = self.run_build()
        offs = meta["parcelOffsets"]
        self.assertEqual(offs["present"], [0, 2])
        self.assertEqual(offs["missing"], [4])
        self.assertFalse(meta["complete"])
        self.assertEqual(meta["dataAsOf"], "2026-12-06")
        wf = meta["joins"]["wildfire"]
        self.assertEqual((wf["records"], wf["nullFolio"], wf["matched"], wf["unmatchedCount"]), (4, 1, 1, 2))
        fs = meta["joins"]["foreshore"]
        # 08-0054-001 is a foreshore lease row: in the parcel pages but not an address.
        self.assertEqual(fs["unmatchedReason"], {"in loaded parcels, but not an address row": 1})

    def test_index_aligned_with_parcels(self):
        parcels, _, index = self.run_build()
        rows = decode(parcels)
        self.assertEqual(len(index["rows"]), len(rows))
        for (house, si, unit), r in zip(index["rows"], rows):
            self.assertEqual(f"{house} {index['streets'][si]}", r["addr"])
            self.assertEqual(unit, r["unit"])

    def test_no_owner_data_anywhere(self):
        self.run_build()
        for name in os.listdir(self.out):
            with open(os.path.join(self.out, name), encoding="utf-8") as fh:
                text = fh.read()
            self.assertNotIn(fixtures.SECRET_NAME, text, name)
            self.assertNotIn(fixtures.SECRET_MAIL, text, name)
        with open(self.report, encoding="utf-8") as fh:
            self.assertNotIn(fixtures.SECRET_NAME, fh.read())

    def test_idempotent_and_picks_up_new_pages(self):
        self.run_build()
        snap = {n: open(os.path.join(self.out, n), "rb").read() for n in os.listdir(self.out)}
        self.run_build()
        again = {n: open(os.path.join(self.out, n), "rb").read() for n in os.listdir(self.out)}
        self.assertEqual(snap, again)
        # The missing last page arrives (plus an overlapping duplicate save of page 0).
        fixtures.write_inputs(self.inp, include_last_page=True)
        shutil.copy(os.path.join(self.inp, "p0.webarchive"), os.path.join(self.inp, "p0-copy.webarchive"))
        parcels, meta, _ = self.run_build()
        self.assertEqual(meta["parcelOffsets"]["missing"], [])
        self.assertTrue(meta["complete"])
        rows = {(r["addr"], r["unit"]): r for r in decode(parcels)}
        self.assertEqual(len(rows), 9)
        self.assertTrue(rows[("7145 Cliff Road", None)]["wildfire"])
        self.assertEqual(meta["counts"]["rawParcelRecords"], 13)

    def test_skips_noise_files(self):
        raw = bp.load_pages([self.inp])
        skipped = {n for n, _ in raw["skipped"]}
        self.assertEqual(skipped, {"other.webarchive", "notes.txt"})


if __name__ == "__main__":
    unittest.main()
