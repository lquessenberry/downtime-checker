"""Item lists for the simulator data branch.

The lists are the source for catalog.json, CLAIMS.json, and PROGRESS.md.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROUTES_NOTE = (
    "Illustrative historical air graph; OpenFlights routes are frozen around 2014, "
    "not a live schedule."
)
HUMAN_CASES = (
    "Documented human epidemiology only. Do not describe engineered spread or trait editing."
)
CDC_EXTRA_NOTE = (
    "Official CDC Category C text names Nipah and hantavirus as examples; included here "
    "as a commonly cited emerging agent on public educational lists."
)

DATA_BRANCH = "data/simulators"
PROD_BRANCH = "feat/globalstatus-prod"
GH_REPO = "lquessenberry/downtime-checker"
WILL_LOGIN = "willlccasey"
WILL_NAME = "Will Casey"
WILL_EMAIL = "212274135+willlccasey@users.noreply.github.com"
CLAIMS_PATH = "globalstatus/data-sim/CLAIMS.json"
CATALOG_PATH = "globalstatus/data-sim/catalog.json"
PROGRESS_PATH = "globalstatus/data-sim/PROGRESS.md"
PLAN_PATH = "docs/simulator-data-plan.md"

EXPECTED_COUNTS = {
    "00-foundation": 6,
    "diseases-airborne": 17,
    "diseases-droplet": 18,
    "diseases-contact": 20,
    "diseases-vector": 40,
    "diseases-food-water": 24,
    "chem-blister": 6,
    "chem-choking": 4,
    "chem-blood": 3,
    "chem-nerve": 6,
    "chem-incapacitating": 2,
    "chem-riot-control": 3,
    "chem-vomiting": 3,
    "chem-toxic-industrial": 26,
    "bio-category-a": 18,
    "bio-category-b": 18,
    "bio-category-c": 14,
    "geo-cities": 1,
    "geo-air-routes": 2,
    "geo-density": 1,
    "99-finalize": 2,
}


def _pairs(*rows: str) -> list[dict]:
    items = []
    for row in rows:
        item_id, name = row.split(" | ", 1)
        items.append({"id": item_id, "name": name})
    return items


def _flag(items: list[dict], item_id: str, **flags: object) -> None:
    for item in items:
        if item["id"] == item_id:
            item.update(flags)
            return
    raise KeyError(item_id)


def _disease(section_id: str, title: str, folder: str, items: list[dict]) -> dict:
    base = f"globalstatus/data-sim/diseases/{folder}"
    schema = "globalstatus/data-sim/schemas/disease.schema.json"
    for item in items:
        item["file"] = f"{base}/{item['id']}.json"
        item.setdefault("schema", schema)
    return {
        "id": section_id,
        "title": title,
        "kind": "disease",
        "folder": base,
        "schema": schema,
        "index": f"{base}/index.json",
        "items": items,
    }


def _chem(section_id: str, title: str, folder: str, items: list[dict]) -> dict:
    base = f"globalstatus/data-sim/chem/{folder}"
    schema = "globalstatus/data-sim/schemas/chemical.schema.json"
    for item in items:
        item["file"] = f"{base}/{item['id']}.json"
        item.setdefault("schema", schema)
    return {
        "id": section_id,
        "title": title,
        "kind": "chemical",
        "folder": base,
        "schema": schema,
        "index": f"{base}/index.json",
        "items": items,
    }


def _bio(section_id: str, title: str, folder: str, items: list[dict]) -> dict:
    base = f"globalstatus/data-sim/bio/{folder}"
    schema = "globalstatus/data-sim/schemas/biological.schema.json"
    for item in items:
        item["file"] = f"{base}/{item['id']}.json"
        item.setdefault("schema", schema)
    return {
        "id": section_id,
        "title": title,
        "kind": "biological",
        "folder": base,
        "schema": schema,
        "index": f"{base}/index.json",
        "items": items,
    }


def build_sections() -> list[dict]:
    airborne = _pairs(
        "measles | Measles",
        "tuberculosis-drug-susceptible | Tuberculosis (drug-susceptible)",
        "tuberculosis-mdr-xdr | MDR / XDR tuberculosis",
        "covid-19 | COVID-19 (SARS-CoV-2, original pandemic period)",
        "influenza-1918 | 1918 influenza (H1N1)",
        "influenza-1957 | 1957 Asian influenza (H2N2)",
        "influenza-1968 | 1968 Hong Kong influenza (H3N2)",
        "influenza-2009-h1n1 | 2009 H1N1 pandemic influenza",
        "influenza-seasonal | Seasonal influenza",
        "influenza-a-h5n1 | Influenza A(H5N1), documented human cases",
        "influenza-a-h7n9 | Influenza A(H7N9), documented human cases",
        "chickenpox | Chickenpox (varicella)",
        "adenovirus-severe | Adenovirus (severe types, e.g. 7, 14, 55)",
        "sars-cov-1 | SARS-CoV-1",
        "mers-cov | MERS-CoV",
        "legionnaires-disease | Legionnaires\u2019 disease",
        "histoplasmosis | Histoplasmosis / other environmental fungi",
    )
    _flag(airborne, "influenza-a-h5n1", safety_note=HUMAN_CASES)
    _flag(airborne, "influenza-a-h7n9", safety_note=HUMAN_CASES)

    droplet = _pairs(
        "smallpox | Smallpox (variola major)",
        "mpox-clade-i | Mpox, clade I",
        "plague-pneumonic | Plague, pneumonic",
        "diphtheria | Diphtheria",
        "meningococcal-disease | Meningococcal disease (Neisseria meningitidis)",
        "pertussis | Pertussis (whooping cough)",
        "rsv | Respiratory syncytial virus (RSV)",
        "human-metapneumovirus | Human metapneumovirus",
        "parainfluenza | Parainfluenza viruses",
        "haemophilus-influenzae-type-b | Haemophilus influenzae type b",
        "invasive-group-a-strep | Invasive group A strep / scarlet fever",
        "pneumococcal-disease | Pneumococcal disease (Streptococcus pneumoniae)",
        "rubella | Rubella",
        "mumps | Mumps",
        "hansens-disease | Hansen\u2019s disease (leprosy)",
        "enterovirus-a71 | Enterovirus A71 (severe HFMD)",
        "enterovirus-d68 | Enterovirus D68",
        "mycoplasma-pneumoniae | Mycoplasma pneumoniae",
    )

    contact = _pairs(
        "ebola | Ebola virus disease",
        "marburg | Marburg virus disease",
        "lassa-fever | Lassa fever",
        "crimean-congo-hemorrhagic-fever | Crimean-Congo hemorrhagic fever",
        "junin | Junin (Argentine hemorrhagic fever)",
        "machupo | Machupo (Bolivian hemorrhagic fever)",
        "hiv-aids | HIV/AIDS",
        "hepatitis-b | Hepatitis B",
        "hepatitis-c | Hepatitis C",
        "hepatitis-d | Hepatitis D",
        "nipah | Nipah virus",
        "hendra | Hendra virus",
        "rabies | Rabies",
        "b-virus | B-virus (herpes B, macaques)",
        "syphilis | Syphilis (untreated)",
        "andes-virus | Andes virus (hantavirus)",
        "clostridioides-difficile | Clostridioides difficile",
        "invasive-staphylococcus-aureus | Invasive Staphylococcus aureus (incl. MRSA)",
        "rat-bite-fever | Rat-bite fever (Streptobacillus moniliformis / Spirillum minus)",
        "kuru | Kuru",
    )

    vector = _pairs(
        "malaria-falciparum | Malaria (Plasmodium falciparum)",
        "malaria-knowlesi | Malaria (P. knowlesi)",
        "malaria-vivax-ovale | Malaria (P. vivax and P. ovale)",
        "dengue | Dengue",
        "yellow-fever | Yellow fever",
        "japanese-encephalitis | Japanese encephalitis",
        "west-nile-virus | West Nile virus",
        "zika-virus | Zika virus",
        "chikungunya | Chikungunya",
        "plague-bubonic | Plague, bubonic",
        "plague-septicemic | Plague, septicemic",
        "epidemic-typhus | Epidemic typhus (Rickettsia prowazekii)",
        "murine-typhus | Murine typhus",
        "scrub-typhus | Scrub typhus (Orientia tsutsugamushi)",
        "rocky-mountain-spotted-fever | Rocky Mountain spotted fever",
        "spotted-fevers | Mediterranean / other spotted fevers (R. conorii and related)",
        "sleeping-sickness-gambiense | Sleeping sickness (T. b. gambiense)",
        "sleeping-sickness-rhodesiense | Sleeping sickness (T. b. rhodesiense)",
        "chagas-disease | Chagas disease (Trypanosoma cruzi)",
        "visceral-leishmaniasis | Visceral leishmaniasis (kala-azar)",
        "babesiosis | Babesiosis",
        "tick-borne-encephalitis | Tick-borne encephalitis",
        "eastern-equine-encephalitis | Eastern equine encephalitis",
        "western-equine-encephalitis | Western equine encephalitis",
        "venezuelan-equine-encephalitis | Venezuelan equine encephalitis",
        "st-louis-encephalitis | St. Louis encephalitis",
        "murray-valley-encephalitis | Murray Valley encephalitis",
        "la-crosse-encephalitis | La Crosse encephalitis",
        "powassan-virus | Powassan virus",
        "rift-valley-fever | Rift Valley fever",
        "kyasanur-forest-disease | Kyasanur Forest disease",
        "omsk-hemorrhagic-fever | Omsk hemorrhagic fever",
        "sfts | Severe fever with thrombocytopenia syndrome (SFTS)",
        "oropouche-virus | Oropouche virus",
        "louse-borne-relapsing-fever | Louse-borne relapsing fever (Borrelia recurrentis)",
        "tick-borne-relapsing-fever | Tick-borne relapsing fever",
        "carrions-disease | Carrion\u2019s disease / Oroya fever (Bartonella bacilliformis)",
        "ehrlichiosis-anaplasmosis | Ehrlichiosis / anaplasmosis",
        "tularemia-ulceroglandular | Tularemia (ulceroglandular and related)",
        "schistosomiasis | Schistosomiasis (snail-borne)",
    )

    food = _pairs(
        "cholera | Cholera",
        "typhoid-fever | Typhoid fever",
        "paratyphoid-fever | Paratyphoid fever",
        "polio | Polio",
        "hepatitis-a | Hepatitis A",
        "hepatitis-e | Hepatitis E",
        "shigellosis | Shigellosis (bacillary dysentery)",
        "rotavirus | Rotavirus",
        "amebic-dysentery | Amebic dysentery (Entamoeba histolytica)",
        "cryptosporidiosis | Cryptosporidiosis",
        "nontyphoidal-salmonella | Nontyphoidal Salmonella",
        "shiga-toxin-e-coli | Shiga-toxin E. coli (incl. O157:H7)",
        "listeriosis | Listeriosis",
        "campylobacteriosis | Campylobacteriosis",
        "norovirus | Norovirus",
        "vibrio-vulnificus | Vibrio vulnificus",
        "foodborne-botulism | Foodborne botulism",
        "naegleria-fowleri | Naegleria fowleri (primary amebic meningoencephalitis)",
        "toxoplasmosis | Toxoplasmosis (severe and congenital)",
        "neurocysticercosis | Neurocysticercosis (Taenia solium)",
        "echinococcosis | Echinococcosis (hydatid disease)",
        "strongyloidiasis | Strongyloidiasis (hyperinfection)",
        "vcjd | Variant Creutzfeldt\u2013Jakob disease (vCJD)",
        "enteritis-necroticans | Enteritis necroticans (pigbel, C. perfringens type C)",
    )

    blister = _pairs(
        "sulfur-mustard | Sulfur mustard (mustard gas, H/HD)",
        "lewisite | Lewisite (L)",
        "nitrogen-mustard-hn-1 | Nitrogen mustard HN-1",
        "nitrogen-mustard-hn-2 | Nitrogen mustard HN-2",
        "nitrogen-mustard-hn-3 | Nitrogen mustard HN-3",
        "phosgene-oxime | Phosgene oxime (CX)",
    )
    choking = _pairs(
        "chlorine | Chlorine",
        "phosgene | Phosgene (CG)",
        "diphosgene | Diphosgene (DP)",
        "chloropicrin | Chloropicrin (PS)",
    )
    _flag(choking, "chlorine", erg_kind="table3", un_hint="1017")
    blood = _pairs(
        "hydrogen-cyanide | Hydrogen cyanide (AC)",
        "cyanogen-chloride | Cyanogen chloride (CK)",
        "arsine | Arsine (SA)",
    )
    nerve = _pairs(
        "tabun | Tabun (GA)",
        "sarin | Sarin (GB)",
        "soman | Soman (GD)",
        "cyclosarin | Cyclosarin (GF)",
        "vx | VX",
        "novichok | Novichok (A-series)",
    )
    incap = _pairs(
        "bz | BZ (3-quinuclidinyl benzilate)",
        "fentanyl-derivative-aerosol | Fentanyl-derivative aerosol",
    )
    riot = _pairs(
        "cs | CS (chlorobenzylidene malononitrile)",
        "cn | CN (chloroacetophenone)",
        "oc | OC (oleoresin capsicum, pepper)",
    )
    vomiting = _pairs(
        "adamsite | Adamsite (DM)",
        "diphenylchloroarsine | Diphenylchloroarsine (DA)",
        "diphenylcyanoarsine | Diphenylcyanoarsine (DC)",
    )
    industrial = _pairs(
        "ammonia-anhydrous | Ammonia, anhydrous",
        "methyl-isocyanate | Methyl isocyanate",
        "hydrogen-sulfide | Hydrogen sulfide",
        "sulfur-dioxide | Sulfur dioxide",
        "hydrogen-fluoride | Hydrogen fluoride (and hydrofluoric acid)",
        "ethylene-oxide | Ethylene oxide",
        "hydrogen-chloride | Hydrogen chloride, anhydrous",
        "phosphine | Phosphine",
        "bromine | Bromine",
        "fluorine | Fluorine",
        "nitrogen-dioxide | Nitrogen dioxide / dinitrogen tetroxide",
        "formaldehyde | Formaldehyde",
        "acrolein | Acrolein",
        "carbon-monoxide | Carbon monoxide",
        "chlorine-dioxide | Chlorine dioxide",
        "methyl-mercaptan | Methyl mercaptan",
        "bromomethane | Bromomethane (methyl bromide)",
        "acrylonitrile | Acrylonitrile",
        "vinyl-chloride | Vinyl chloride",
        "toluene-diisocyanate | Toluene diisocyanate (TDI)",
        "sulfur-trioxide-oleum | Sulfur trioxide / oleum",
        "hydrazine | Hydrazine",
        "titanium-tetrachloride | Titanium tetrachloride",
        "phosphorus-trichloride | Phosphorus trichloride",
        "nickel-carbonyl | Nickel carbonyl",
        "organophosphate-pesticides | Organophosphate pesticides (e.g. parathion)",
    )
    _flag(industrial, "ammonia-anhydrous", erg_kind="table3", un_hint="1005")
    _flag(industrial, "sulfur-dioxide", erg_kind="table3", un_hint="1079")
    _flag(industrial, "hydrogen-fluoride", erg_kind="table3", un_hint="1052")
    _flag(industrial, "ethylene-oxide", erg_kind="table3", un_hint="1040")
    _flag(industrial, "hydrogen-chloride", erg_kind="table3", un_hint="1050/2186")

    bio_a = _pairs(
        "anthrax-inhalational | Anthrax, inhalational (Bacillus anthracis)",
        "anthrax-cutaneous | Anthrax, cutaneous",
        "anthrax-gastrointestinal | Anthrax, gastrointestinal",
        "botulinum-toxin | Botulinum toxin (botulism)",
        "plague-pneumonic | Plague, pneumonic (Yersinia pestis)",
        "plague-bubonic | Plague, bubonic",
        "smallpox | Smallpox (variola major)",
        "tularemia-pneumonic | Tularemia, pneumonic / typhoidal (Francisella tularensis)",
        "tularemia-ulceroglandular | Tularemia, ulceroglandular",
        "ebola | Ebola virus disease",
        "marburg | Marburg virus disease",
        "lassa-fever | Lassa fever",
        "machupo | Machupo (Bolivian hemorrhagic fever)",
        "junin | Junin (Argentine hemorrhagic fever)",
        "guanarito | Guanarito (Venezuelan hemorrhagic fever)",
        "sabia | Sabi\u00e1 (Brazilian hemorrhagic fever)",
        "chapare | Chapare virus",
        "lujo | Lujo virus",
    )
    bio_b = _pairs(
        "brucellosis | Brucellosis (Brucella species)",
        "clostridium-perfringens-epsilon-toxin | Clostridium perfringens epsilon toxin",
        "salmonella-typhi | Salmonella Typhi (typhoid fever)",
        "nontyphoidal-salmonella | Nontyphoidal Salmonella",
        "shiga-toxin-e-coli | Shiga-toxin E. coli (O157:H7 and related)",
        "shigella | Shigella (incl. S. dysenteriae type 1)",
        "glanders | Glanders (Burkholderia mallei)",
        "melioidosis | Melioidosis (Burkholderia pseudomallei)",
        "psittacosis | Psittacosis (Chlamydia psittaci)",
        "q-fever | Q fever (Coxiella burnetii)",
        "ricin | Ricin toxin",
        "staphylococcal-enterotoxin-b | Staphylococcal enterotoxin B (SEB)",
        "epidemic-typhus | Epidemic typhus (Rickettsia prowazekii)",
        "venezuelan-equine-encephalitis | Venezuelan equine encephalitis (VEE)",
        "eastern-equine-encephalitis | Eastern equine encephalitis (EEE)",
        "western-equine-encephalitis | Western equine encephalitis (WEE)",
        "cholera | Cholera (Vibrio cholerae) \u2014 water threat",
        "cryptosporidium-parvum | Cryptosporidium parvum \u2014 water threat",
    )
    bio_c = _pairs(
        "nipah | Nipah virus",
        "hendra | Hendra virus",
        "hantavirus-pulmonary-syndrome | Hantavirus pulmonary syndrome (e.g. Sin Nombre)",
        "andes-virus | Andes virus (hantavirus)",
        "hemorrhagic-fever-renal-syndrome | Hemorrhagic fever with renal syndrome (e.g. Hantaan, Dobrava, Puumala)",
        "crimean-congo-hemorrhagic-fever | Crimean-Congo hemorrhagic fever",
        "tick-borne-encephalitis | Tick-borne encephalitis",
        "kyasanur-forest-disease | Kyasanur Forest disease",
        "omsk-hemorrhagic-fever | Omsk hemorrhagic fever",
        "yellow-fever | Yellow fever",
        "sars-cov-1 | SARS-CoV-1",
        "mers-cov | MERS-CoV",
        "pandemic-avian-influenza | Pandemic / avian influenza (documented human disease only)",
        "multidrug-resistant-tuberculosis | Multidrug-resistant tuberculosis",
    )
    for item in bio_c:
        if item["id"] not in {"nipah", "hantavirus-pulmonary-syndrome"}:
            item["needs_cdc_category_note"] = True
    _flag(bio_c, "pandemic-avian-influenza", safety_note=HUMAN_CASES)

    cities = {
        "id": "cities15000",
        "name": "GeoNames cities15000 and Natural Earth populated places",
        "file": "globalstatus/data-sim/geo/cities/cities15000.json",
        "schema": "globalstatus/data-sim/schemas/geo-city.schema.json",
    }
    airports = {
        "id": "airports",
        "name": "OurAirports and OpenFlights airport locations",
        "file": "globalstatus/data-sim/geo/airports/airports.json",
        "schema": "globalstatus/data-sim/schemas/geo-airport.schema.json",
    }
    routes = {
        "id": "openflights-routes",
        "name": "OpenFlights routes (historical graph, frozen around 2014)",
        "file": "globalstatus/data-sim/geo/routes/openflights-routes.json",
        "schema": "globalstatus/data-sim/schemas/geo-route.schema.json",
    }
    density = {
        "id": "country-population-density",
        "name": "Country population density",
        "file": "globalstatus/data-sim/geo/density/country-population-density.json",
        "schema": "globalstatus/data-sim/schemas/geo-density.schema.json",
    }

    foundation_items = [
        ("schemas", "JSON schemas"),
        ("claims-json", "CLAIMS.json"),
        ("progress-md", "PROGRESS.md"),
        ("plan-doc", "docs/simulator-data-plan.md"),
        ("launcher", "Desktop launcher"),
        ("stub-indexes", "Stub index.json files"),
    ]

    sections = [
        {
            "id": "00-foundation",
            "title": "Foundation",
            "kind": "foundation",
            "folder": "globalstatus/data-sim",
            "schema": None,
            "index": None,
            "items": [{"id": item_id, "name": name, "file": None} for item_id, name in foundation_items],
        },
        _disease("diseases-airborne", "Diseases \u2014 airborne", "airborne", airborne),
        _disease("diseases-droplet", "Diseases \u2014 droplet", "droplet", droplet),
        _disease("diseases-contact", "Diseases \u2014 contact", "contact", contact),
        _disease("diseases-vector", "Diseases \u2014 vector", "vector", vector),
        _disease("diseases-food-water", "Diseases \u2014 food and water", "food-water", food),
        _chem("chem-blister", "Chemical \u2014 blister", "blister", blister),
        _chem("chem-choking", "Chemical \u2014 choking", "choking", choking),
        _chem("chem-blood", "Chemical \u2014 blood", "blood", blood),
        _chem("chem-nerve", "Chemical \u2014 nerve", "nerve", nerve),
        _chem("chem-incapacitating", "Chemical \u2014 incapacitating", "incapacitating", incap),
        _chem("chem-riot-control", "Chemical \u2014 riot control", "riot-control", riot),
        _chem("chem-vomiting", "Chemical \u2014 vomiting", "vomiting", vomiting),
        _chem("chem-toxic-industrial", "Chemical \u2014 toxic industrial", "toxic-industrial", industrial),
        _bio("bio-category-a", "Biological \u2014 CDC Category A", "category-a", bio_a),
        _bio("bio-category-b", "Biological \u2014 CDC Category B", "category-b", bio_b),
        _bio("bio-category-c", "Biological \u2014 Category C and commonly cited emerging", "category-c", bio_c),
        {
            "id": "geo-cities",
            "title": "Geo \u2014 cities",
            "kind": "geo",
            "folder": "globalstatus/data-sim/geo/cities",
            "schema": "globalstatus/data-sim/schemas/geo-city.schema.json",
            "index": "globalstatus/data-sim/geo/cities/index.json",
            "items": [cities],
        },
        {
            "id": "geo-air-routes",
            "title": "Geo \u2014 airports and routes",
            "kind": "geo",
            "folder": "globalstatus/data-sim/geo",
            "schema": None,
            "index": "globalstatus/data-sim/geo/routes/index.json",
            "indexes": [
                "globalstatus/data-sim/geo/airports/index.json",
                "globalstatus/data-sim/geo/routes/index.json",
            ],
            "index_notes": {
                "globalstatus/data-sim/geo/routes/index.json": ROUTES_NOTE,
            },
            "items": [airports, routes],
        },
        {
            "id": "geo-density",
            "title": "Geo \u2014 country density",
            "kind": "geo",
            "folder": "globalstatus/data-sim/geo/density",
            "schema": "globalstatus/data-sim/schemas/geo-density.schema.json",
            "index": "globalstatus/data-sim/geo/density/index.json",
            "items": [density],
        },
        {
            "id": "99-finalize",
            "title": "Finalize",
            "kind": "finalize",
            "folder": "globalstatus/data-sim",
            "schema": None,
            "index": None,
            "items": [
                {
                    "id": "root-indexes",
                    "name": "Root index.json files",
                    "file": None,
                },
                {
                    "id": "report",
                    "name": "Completion report",
                    "file": "globalstatus/data-sim/REPORT.md",
                },
            ],
        },
    ]
    _check_counts(sections)
    return sections


def _check_counts(sections: list[dict]) -> None:
    seen = []
    for section in sections:
        seen.append(section["id"])
        count = len(section["items"])
        expected = EXPECTED_COUNTS[section["id"]]
        if count != expected:
            raise RuntimeError(f"{section['id']} has {count} items, expected {expected}")
        ids = [item["id"] for item in section["items"]]
        if len(ids) != len(set(ids)):
            raise RuntimeError(f"duplicate id in {section['id']}")
    if seen != list(EXPECTED_COUNTS):
        raise RuntimeError("section order does not match the brief")


def build_catalog() -> dict:
    return {"schema_version": 1, "branch": DATA_BRANCH, "sections": build_sections()}


def empty_claim(total: int) -> dict:
    return {
        "status": "available",
        "claimed_by": None,
        "claimed_at": None,
        "heartbeat_at": None,
        "paused_at": None,
        "done_at": None,
        "items_done": 0,
        "items_total": total,
    }


def build_claims(now: str, foundation_user: str) -> dict:
    sections = {}
    for section in build_sections():
        entry = empty_claim(len(section["items"]))
        if section["id"] == "00-foundation":
            entry.update(
                {
                    "status": "done",
                    "claimed_by": foundation_user,
                    "claimed_at": now,
                    "done_at": now,
                    "items_done": len(section["items"]),
                }
            )
        sections[section["id"]] = entry
    return {"schema_version": 1, "stale_after_minutes": 120, "sections": sections}


def render_progress(checked: dict[str, set[str]] | None = None) -> str:
    """Render PROGRESS.md. `checked` maps section id to item ids that are done."""
    checked = checked or {"00-foundation": {item["id"] for item in build_sections()[0]["items"]}}
    lines = [
        "# Simulator data progress",
        "",
        "Branch: `data/simulators`. Check a box only after that file is valid and pushed.",
        "Do not merge this branch into `feat/globalstatus-prod`.",
        "",
        "Item ids are stable. Do not rename them after compile starts.",
        "",
    ]
    for section in build_sections():
        done_ids = checked.get(section["id"], set())
        total = len(section["items"])
        done = sum(1 for item in section["items"] if item["id"] in done_ids)
        lines.append(f"## {section['id']} ({done}/{total})")
        lines.append("")
        lines.append(section["title"])
        lines.append("")
        for item in section["items"]:
            mark = "x" if item["id"] in done_ids else " "
            lines.append(f"- [{mark}] {item['id']} \u2014 {item['name']}")
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def _dump(path: Path, payload: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def index_paths(section: dict) -> list[str]:
    if section.get("indexes"):
        return list(section["indexes"])
    if section.get("index"):
        return [section["index"]]
    return []


def stub_index(section: dict, index_path: str) -> dict:
    payload = {"schema_version": 1, "section": section["id"], "items": []}
    note = (section.get("index_notes") or {}).get(index_path)
    if note:
        payload["note"] = note
    return payload


def write_scaffold(repo: Path, now: str | None = None, foundation_user: str = WILL_LOGIN) -> None:
    """Write catalog, claims, progress, and empty indexes. Does not touch site code."""
    repo = Path(repo)
    if now is None:
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    catalog = build_catalog()
    _dump(repo / CATALOG_PATH, catalog)
    _dump(repo / CLAIMS_PATH, build_claims(now, foundation_user))
    progress = repo / PROGRESS_PATH
    progress.parent.mkdir(parents=True, exist_ok=True)
    progress.write_text(render_progress(), encoding="utf-8")

    root_indexes = {
        "globalstatus/data-sim/diseases/index.json": {
            "schema_version": 1,
            "kind": "disease",
            "sections": ["airborne", "droplet", "contact", "vector", "food-water"],
            "items": [],
        },
        "globalstatus/data-sim/chem/index.json": {
            "schema_version": 1,
            "kind": "chemical",
            "sections": [
                "blister",
                "choking",
                "blood",
                "nerve",
                "incapacitating",
                "riot-control",
                "vomiting",
                "toxic-industrial",
            ],
            "items": [],
        },
        "globalstatus/data-sim/bio/index.json": {
            "schema_version": 1,
            "kind": "biological",
            "sections": ["category-a", "category-b", "category-c"],
            "items": [],
        },
        "globalstatus/data-sim/geo/index.json": {
            "schema_version": 1,
            "kind": "geo",
            "sections": ["cities", "airports", "routes", "density"],
            "items": [],
        },
    }
    for rel, payload in root_indexes.items():
        _dump(repo / rel, payload)
    for section in catalog["sections"]:
        for rel in index_paths(section):
            _dump(repo / rel, stub_index(section, rel))


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
