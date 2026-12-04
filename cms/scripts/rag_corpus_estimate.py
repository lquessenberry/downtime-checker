#!/usr/bin/env python3
"""Count the RAG corpus from the repo seed data (design aid for docs/RAG-DESIGN.md).

Read-only. Needs no network and no keys. Prints entities, characters, an estimated
token count (chars / 4, English prose; real tokenizers differ by about +/-20%) and
a chunk count at the design's chunk size, per collection and in total.

    python3 cms/scripts/rag_corpus_estimate.py [--json]

The include/exclude rules mirror section 4 of RAG-DESIGN.md. Keep them in step.
"""
import json, os, re, sys, math

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'modules', 'custom')
CHUNK_TOKENS = 350   # target chunk size in tokens
OVERLAP = 0.12       # share repeated between neighbouring chunks of one long entity
CHARS_PER_TOKEN = 4.0


def items(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as fh:
        return json.load(fh)['items']


def clean(*parts):
    return re.sub(r'\s+', ' ', ' '.join(str(p) for p in parts if p not in (None, '', [], {}))).strip()


def sections_text(raw):
    try:
        return clean(*[f"{s.get('h', '')}. {s.get('p', '')}" for s in json.loads(raw)])
    except Exception:
        return ''


def sim_text(it):
    out = [r.get('label', '') + '. ' + r.get('meaning', '') for r in it.get('rings', [])]
    out += [s.get('label', '') + ' (' + str(s.get('when', '')) + '). ' + s.get('text', '') for s in it.get('stages', [])]
    out += [str(s.get('text', s)) if isinstance(s, dict) else str(s) for s in it.get('steps', [])]
    return clean(*out)


def main():
    layers = items('gs_core/seed/layers.json')
    sources = items('gs_core/seed/sources.json')
    providers = items('gs_core/seed/providers.json')
    pins = items('gs_core/seed/pins.json')
    sims = items('gs_core/seed/simulators.json')
    sim_items = items('gs_app_data/seed/sim_items.json')
    wiki = items('gs_support/seed/wiki.json')
    kb = items('gs_support/seed/kb.json')
    landings = items('gs_marketing/seed/landings.json')
    alerts = items('gs_app_data/seed/alert_categories.json')
    playlists = items('gs_wiring/seed/playlists.json')
    streams = items('gs_wiring/seed/streams.json')
    weapons = items('gs_app_data/seed/weapons.json')
    zones = items('gs_app_data/seed/blast_zones.json')
    regions = items('gs_core/seed/regions.json')
    lay = {l['key']: l for l in layers}
    blocked_sens = {'crime', 'designation', 'violence'}   # never indexed (records live outside the CMS anyway)

    rows = []  # (collection, entities, text list, included?)

    def add(name, texts, note=''):
        chars = sum(len(t) for t in texts)
        toks = chars / CHARS_PER_TOKEN
        chunks = sum(max(1, math.ceil(len(t) / CHARS_PER_TOKEN / (CHUNK_TOKENS * (1 - OVERLAP)))) for t in texts)
        rows.append({'collection': name, 'entities': len(texts), 'chars': chars, 'tokens': int(toks), 'chunks': chunks, 'note': note})

    ok_layers = [l for l in layers if l.get('sensitivity') not in blocked_sens and l['key'] not in ('historical-borders',)]
    add('layers (name, group, description, credit)', [clean(l['name'], l.get('desc'), l.get('credit')) for l in ok_layers],
        f"{len(layers) - len(ok_layers)} blocked layers left out")
    live_sources = [s for s in sources if s.get('access_mode') not in ('candidate',)]
    add('sources (provenance chunk: label, provider, licence, cadence)', [clean(s['label'], s.get('provider'), s.get('license'), s.get('notes'), s.get('access_mode')) for s in live_sources],
        f"{len(sources) - len(live_sources)} candidate sources left out")
    add('providers and licences (attribution)', [clean(p['label'], p.get('kind'), p.get('terms'), p.get('legal_status')) for p in providers])
    pin_ok = [p for p in pins if lay.get(p['layer'], {}).get('sensitivity') not in blocked_sens]
    add('pins (curated places and historical events)', [clean(p['name'], p.get('place'), p.get('date_label'), p.get('summary'), p.get('details'), sections_text(p.get('sections', ''))) for p in pin_ok],
        f"geo-coded; {len(pins) - len(pin_ok)} pins on blocked layers left out")
    add('simulators (catalog entries, disclaimers)', [clean(s['name'], s.get('class'), s.get('mode')) for s in sims])
    add('simulator items (public-health stage text, no model parameters)', [sim_text(i) for i in sim_items])
    add('nuke weapons and blast-zone text (public OTA / Glasstone data, no calculator)',
        [clean(w.get('id'), w.get('burst'), w.get('height')) for w in weapons] + [clean(z.get('title'), z.get('text'), z.get('effect')) for z in zones])
    add('wiki, public pages', [clean(w['label'], w['body']) for w in wiki if w.get('audience') == 'public'])
    add('support knowledge base, public', [clean(k['label'], k['body']) for k in kb if k.get('audience') == 'public'])
    add('landings (gs_marketing)', [clean(l['headline'], l['body'], l.get('seo_description')) for l in landings if l.get('status') == 'active'])
    add('alert categories', [clean(a['title'], a['description']) for a in alerts])
    add('AM/FM city clusters (station lists, geo-coded)', [clean(p['label'], p.get('country'), '; '.join(s.split('|')[0].strip() for s in p.get('stations', []))) for p in playlists],
        'only after the station-list licence is confirmed (section 4)')
    add('scanner and WebSDR links (link-only records)', [clean(s['label'], s.get('place'), s.get('kind'), s.get('url')) for s in streams])
    add('regions (gazetteer)', [clean(r['label'], r.get('region_type'), r.get('iso2')) for r in regions])

    excluded = {
        'wiki, staff (ops-*)': sum(1 for w in wiki if w.get('audience') != 'public'),
        'ideas backlog': len(items('gs_app_data/seed/ideas.json')),
        'candidate sources': len(sources) - len(live_sources),
        'blocked-sensitivity layers': len(layers) - len(ok_layers),
    }
    tot = {k: sum(r[k] for r in rows) for k in ('entities', 'chars', 'tokens', 'chunks')}
    if '--json' in sys.argv:
        print(json.dumps({'rows': rows, 'total': tot, 'excluded': excluded}, indent=1))
        return
    w = max(len(r['collection']) for r in rows)
    print(f"{'collection'.ljust(w)} {'entities':>9} {'chars':>10} {'~tokens':>9} {'chunks':>7}")
    for r in rows:
        print(f"{r['collection'].ljust(w)} {r['entities']:>9,} {r['chars']:>10,} {r['tokens']:>9,} {r['chunks']:>7,}  {r['note']}")
    print(f"{'TOTAL'.ljust(w)} {tot['entities']:>9,} {tot['chars']:>10,} {tot['tokens']:>9,} {tot['chunks']:>7,}")
    print('excluded:', excluded)


if __name__ == '__main__':
    main()
