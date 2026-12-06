"""Small synthetic fixtures for build-parcels tests.

Everything here is made up. make_webarchive() writes a Safari-style
.webarchive (binary plist) holding an ArcGIS JSON page inside <pre>, the way
Safari saves a REST query page.
"""

import html
import json
import plistlib

BASE = "https://dwvmaps.westvancouver.ca/server/rest/services"
PARCELS = BASE + "/Cadastral/PublishedService_ParcelsExternal/MapServer/0/query"
PLANNING = BASE + "/Planning/PublishedService_PlanningExternal/MapServer/{}/query"


def page_url(layer_url, offset, count=2, out_fields="*"):
    return (f"{layer_url}?where=1%3D1&outFields={out_fields}&returnGeometry=false"
            f"&resultOffset={offset}&resultRecordCount={count}&f=json")


def make_webarchive(path, url, payload):
    body = "<html><head></head><body><pre>" + html.escape(json.dumps(payload)) + "</pre></body></html>"
    plist = {
        "WebMainResource": {
            "WebResourceURL": url,
            "WebResourceData": body.encode("utf-8"),
            "WebResourceMIMEType": "text/html",
            "WebResourceTextEncodingName": "UTF-8",
            "WebResourceFrameName": "",
        }
    }
    with open(path, "wb") as fh:
        plistlib.dump(plist, fh, fmt=plistlib.FMT_BINARY)


def parcel(oid, gis, house, street, folio=None, unit=None, pid=None, zone="RS5",
           cls="Single Family Residential", area=700.0, built="2006-10", plan="4823",
           legal="LOT 6 BLOCK 0 DISTRICT LOT 775 PLAN 4823", postal="V7V 1S1",
           use="SINGLE FAMILY DWELLING", ocp="Detached Residential"):
    addr = f"{house or 0} {street or ''} {unit or ''}"
    return {"attributes": {
        "OBJECTID": oid, "GIS_ID": gis, "FOLIO": folio, "PID": pid, "UNIT": unit,
        "HOUSE": house, "STREET": street, "ADDRESS": addr,
        "ZONING_DESIGNATION": zone, "CLASS": cls,
        "ZONING_BYLAW_URL": f"https://example.invalid/{zone}.pdf" if zone else None,
        "Shape.STArea()": area, "DATE_BUILT": built, "PLAN_NUMBER": plan,
        "LEGAL_LONG1": legal, "POSTAL_CODE": postal, "ACTUAL_USE_CODE_DESC": use,
        "LAND_USE_DESIGNATION": ocp, "NEIGHBOURHOOD_DESC": "AMBLESIDE - INGLEWOOD",
    }}


STRATA_LEGAL = "STRATA LOT {} DISTRICT LOT 554 STRATA PLAN VR. 840, TOGETHER WITH AN INTEREST"

# Page at offset 0: plain lots, duplicates, split zone, park, foreshore lease.
PAGE0 = [
    parcel(1, 10, 1835, "ESQUIMALT AVENUE", folio="13-0519", pid="11305037", built="2006-10"),
    parcel(2, 10, 1835, "ESQUIMALT AVENUE", folio="13-0519", pid="11305037", built="2006-10"),  # identical copy
    parcel(3, 11, 1068, "INGLEWOOD AVENUE", folio="12-0633", pid="009-111-222", zone="RS5", area=1500.0, built="JAN 1916"),
    parcel(4, 12, 1068, "INGLEWOOD AVENUE", folio="12-0633", pid="009-111-222", zone="PA2", cls="Institutional Use", area=411.0, built="JAN 1916"),
    parcel(5, 13, 0, "LAWSON CREEK PARK", folio=None, unit="PARK", zone="RS3"),
    parcel(6, 14, 3330, "RADCLIFFE AVENUE", folio="08-0054-001", unit="F/S", legal="FORESHORE DIRECTLY IN FRONT OF LOT G"),
    parcel(7, 15, 2443, "MARINE DRIVE", folio="06-0893", pid="006-316-514", zone="C2", cls="Commerical", built="87"),
    parcel(8, 16, 14, "14TH STREET", folio="10-0065-003", pid="010-633-936", zone="CD44", cls="Comprehensive Development", built="25"),
]

# Page at offset 2: strata building on lot 06-0290 (plan VAS840), with one
# address-only record (no folio, pid or zone) on the same polygon.
PAGE2 = [
    parcel(9, 20, 150, "24TH STREET", folio="06-0290-013", unit="203", pid="006-006-183", zone="RM1",
           cls="Multi Family Residential", area=4916.5, plan="VAS840", legal=STRATA_LEGAL.format(14), use="STRATA-LOT RES. (CONDO)"),
    parcel(10, 20, 150, "24TH STREET", folio="06-0290-014", unit="204", pid="006-006-191", zone="RM1",
           cls="Multi Family Residential", area=4916.5, plan="VAS840", legal=STRATA_LEGAL.format(15), use="STRATA-LOT RES. (CONDO)"),
    parcel(11, 20, 150, "24TH STREET", folio=None, unit="305", pid=None, zone=None, cls=None, area=4916.5,
           plan=None, legal=None, use=None, ocp=None, built=None),
    parcel(12, 21, 2210, "CHIPPENDALE ROAD", folio="24-0810-221-001", unit="PH 1", pid="025-900-153", zone="CD19",
           cls="Comprehensive Development", area=4134.0, plan="BCS749", legal="STRATA LOT 14 DISTRICT LOT 888"),
]

# Offset 4 would be the last page; tests add it to check idempotent re-runs.
PAGE4 = [
    parcel(13, 30, 7145, "CLIFF ROAD", folio="01-0563", pid="009-000-001", zone="RS3", built=None),
]

TOTAL = 5

WILDFIRE = [{"attributes": {"FOLIO": f}} for f in ["24-0810-221", "01-0563", None, "99-9999"]]
FORESHORE = [{"attributes": {"FOLIO": f}} for f in ["VR840", "08-0054-001", "10-0065-003 (REMAINDER)"]]

SECRET_NAME = "ZZOWNERNAMEZZ"
SECRET_MAIL = "ZZMAILINGADDRESSZZ"
HERITAGE = [
    {"attributes": {"OBJECTID": 1, "FOLIO": "12-0633", "ATTRIB_VALUE": "SUPPORT", "NAME1": SECRET_NAME,
                    "MAILING_ADDRESS": SECRET_MAIL, "PID": "009-111-222"}},
    {"attributes": {"OBJECTID": 2, "FOLIO": "13-0519", "ATTRIB_VALUE": "REGISTERED", "NAME1": SECRET_NAME,
                    "MAILING_ADDRESS": SECRET_MAIL}},
    {"attributes": {"OBJECTID": 3, "FOLIO": "06-0290", "ATTRIB_VALUE": "DESIGNATED & HRA", "NAME1": SECRET_NAME,
                    "MAILING_ADDRESS": SECRET_MAIL}},
]


def write_inputs(directory, include_last_page=False):
    """Write a fixture set into directory; return list of paths."""
    import os
    files = []

    def w(name, url, payload):
        p = os.path.join(directory, name)
        make_webarchive(p, url, payload)
        files.append(p)

    w("p0.webarchive", page_url(PARCELS, 0), {"features": PAGE0, "exceededTransferLimit": True})
    w("p2.webarchive", page_url(PARCELS, 2), {"features": PAGE2, "exceededTransferLimit": True})
    if include_last_page:
        w("p4.webarchive", page_url(PARCELS, 4), {"features": PAGE4})
    w("count.webarchive", PARCELS + "?where=1%3D1&returnCountOnly=true&f=json", {"count": TOTAL})
    w("wf.webarchive", page_url(PLANNING.format(6), 0, out_fields="FOLIO"), {"features": WILDFIRE})
    w("fs.webarchive", page_url(PLANNING.format(7), 0, out_fields="FOLIO"), {"features": FORESHORE})
    w("heritage-upload", PLANNING.format(1) + "?where=1%3D1&outFields=%2A&returnGeometry=true&f=json",
      {"features": HERITAGE})
    # Noise: an unrelated page and a non-plist file must be skipped.
    w("other.webarchive", "https://example.invalid/whatever?f=json", {"features": []})
    with open(os.path.join(directory, "notes.txt"), "w") as fh:
        fh.write("not a webarchive")
    return files
