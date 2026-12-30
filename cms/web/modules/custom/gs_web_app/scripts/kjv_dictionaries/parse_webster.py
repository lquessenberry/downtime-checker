"""Extract Webster 1828 entries from the public-domain Internet Archive OCR."""
import bisect
import collections
import os
import re
import unicodedata

ACC = "'" + chr(96) + "’‘´"

POS_MAIN = r"(?:n\.|a\.|v\.|V\.|adv\.|prep\.|pron\.|conj\.|exclam\.|interj\.|pp\.|ppr\.|pret\.|part\.|pl\.|plu\.)"
POS_OCR = {
    # Italic "n." is frequently misread by the OCR.
    **dict.fromkeys(['71.', 'Ji.', 'ji.', 'JI.', '«.', ')i.', '?i.', '7i.',
                     ')!.', '?!.', '7!.', '»!.', ')!.', '»i.', '».', '„.',
                     '77.', '>i.', 'J!.', ';i.', '?7.', '7(.', 'Jt.', '/i.',
                     '/!.', '>!.', '?i.'], 'n.'),
    **dict.fromkeys(["I'.", "I',", "1'.", "i'."], 'v.'),
    **dict.fromkeys(['/>/>.', '/)/).', 'p/>.', 'p».', ';);).', ';)p.'], 'pp.'),
    **dict.fromkeys([';)pr.', ';);)r.', '/)/)r.', ';;pr.'], 'ppr.'),
}
POS_START = re.compile(r"^(?:" + POS_MAIN + r"|\[)")
LEGACY = re.compile(r"^\s*([A-Z][A-Z" + ACC + r"\-]+)\s*([,.;])?\s+(.*)$")
LEGACY_POS = re.compile(r"^(?:" + POS_MAIN + r"|r\.|\[|[a-z])")


def plain(s):
    s = unicodedata.normalize('NFKD', s)
    return ''.join(c for c in s if not unicodedata.combining(c))


def norm_head(h):
    return ''.join(c for c in plain(h) if c not in ACC).strip().lower()


def alpha(k):
    return re.sub('[^a-z]', '', k)


def is_header(line):
    s = line.strip()
    return bool(re.fullmatch(r'\d{1,4}|[A-Z]{3}|[A-Z]{2,4}\s+[A-Z]{2,4}|(?:[A-Z]\s+){1,5}[A-Z]', s))


def clean(lines):
    paras = []
    para = ''
    for line in lines:
        line = re.sub(r'\s+', ' ', line.strip())
        if not line or is_header(line):
            continue
        if not para:
            para = line
        elif re.match(r'^\d{1,2}[.,]\s+[A-Z]', line):
            paras.append(para)
            para = line
        elif re.search(r'[A-Za-z]-$', para) and re.match(r'[a-z]', line):
            para = para[:-1] + line
        else:
            para += ' ' + line
    if para:
        paras.append(para)
    return re.sub(r'\s+([,;:.!?])', r'\1', '\n'.join(paras))


PUNCT = set(".,;:'’‘\"“”!?()[]-—/&=*")


def metrics(text):
    tokens = text.split()
    if not tokens:
        return 1.0, 1.0
    bad = sum(1 for c in text if not (c.isalnum() or c.isspace() or c in PUNCT))
    junk = sum(
        1 for t in tokens
        if any(c in '<>{}|^~' for c in t)
        or (any(c.isdigit() for c in t) and any(c.isalpha() for c in t))
        or (len(t) >= 4 and not re.search('[aeiouyAEIOUY]', t)
            and not re.fullmatch(r'[IVXLCDM]+[.,;]?', t))
    )
    return bad / len(text), junk / len(tokens)


def good(text):
    tokens = text.split()
    if len(tokens) < 2 or len(text) < 8:
        return False
    bad, junk = metrics(text)
    # Count defects in the definition without treating grammatical abbreviations
    # such as "ppr." as damaged words.
    body = re.sub(r'^(?:' + POS_MAIN + r'|[ti]\.)(?:\s+|$)|^\s+', '', text)
    body = re.sub(r'^[ti]\.\s+', '', body)
    b2, j2 = metrics(body if body else text)
    acceptable = min(junk, j2) <= .08
    readable = bool(re.search(r'[A-Za-z]{3,}', text))
    if acceptable and bad <= .035 and readable:
        return True
    # A single damaged token should not discard an otherwise readable short entry.
    bad_tokens = sum(
        1 for t in tokens
        if metrics(t)[0] > 0 or (
            len(t) >= 4 and not re.search('[aeiouyAEIOUY]', t)
            and not re.fullmatch(r'(?:' + POS_MAIN + r'|[IVXLCDM]+[.,;]?)', t)
        )
    )
    english = [t for t in tokens if re.fullmatch(r'[a-z]{3,}[.,;]?', t)]
    return len(tokens) <= 15 and bad_tokens <= 1 and len(english) >= 2


def repair(text, vocab=None):
    # Foreign-script etymologies are often badly damaged by OCR. If the
    # bracketed etymology is mostly unreadable, keep the English definition.
    a, b = text.find('['), text.find(']')
    if 0 <= a < 25 and b > a:
        etymology = text[a:b + 1]
        rest = (text[:a] + text[b + 1:]).lstrip()
        tokens = etymology.split()
        noisy = sum(
            1 for t in tokens
            if any(not (c.isalnum() or c in PUNCT) for c in t)
            or re.search(r'[A-Za-z]/[A-Za-z]|[()<][^ ]*[A-Za-z].*[>;]', t)
            or (len(t) >= 4 and any(c.isdigit() for c in t) and any(c.isalpha() for c in t))
        )
        unknown = 0
        if vocab is not None:
            for t in tokens:
                word = re.sub(r'^[^A-Za-z]+|[^A-Za-z]+$', '', t)
                if len(word) >= 3 and word.lower() not in vocab.freq:
                    unknown += 1
        damaged = tokens and (noisy / len(tokens) >= .12 or
                              (len(tokens) >= 12 and (unknown + noisy) / len(tokens) >= .18))
        if len(rest.split()) >= 3 and damaged:
            text = rest

    bad, junk = metrics(text)
    if bad <= .025 and junk <= .06:
        return text
    tokens = text.split()
    if (bad > .035 or junk > .08) and len(tokens) >= 8:
        kept = []
        for token in tokens:
            unusual = sum(1 for c in token if not (c.isalnum() or c in PUNCT))
            if unusual and unusual / len(token) >= .3:
                continue
            kept.append(token.replace('|', ''))
        # Do not salvage an entry if much of it would have to be removed.
        if len(kept) >= .88 * len(tokens):
            text = ' '.join(kept)
    return text.strip()


def split_entry(line):
    s = line.strip()
    if not s:
        return None
    legacy = LEGACY.match(s)
    if legacy:
        head, punct, rest = legacy.groups()
        # Preserve the original split when the headword itself is undamaged.
        if not head.endswith('-'):
            first = rest.split(None, 1)[0]
            if punct and first in POS_OCR:
                return head, POS_OCR[first] + rest[len(first):]
            if LEGACY_POS.match(rest) and (punct or POS_START.match(rest)):
                return head, rest
    stripped = re.sub(r'^[^\w€£]+', '', s)
    for variant in ([s] if stripped == s else [s, stripped]):
        for m in re.finditer(r'[,.;:]', variant[:48]):
            head = variant[:m.start()].strip()
            rest = variant[m.end():].lstrip()
            if not head or not rest:
                continue
            first = rest.split(None, 1)[0]
            if POS_START.match(rest):
                # Avoid treating a sentence as an entry by jumping over its punctuation.
                return head, rest
            if first in POS_OCR:
                return head, POS_OCR[first] + rest[len(first):]
            # A period is also sometimes inserted inside a damaged headword.
            if m.group() != '.' or len(head) > 30:
                break
    legacy = LEGACY.match(s)
    if legacy:
        head, punct, rest = legacy.groups()
        if LEGACY_POS.match(rest) and (punct or POS_START.match(rest)):
            return head, rest
    m = re.match(r'^(.{2,35}?)\s+(' + POS_MAIN + r'\s+.*)$', stripped)
    if m:
        return m.group(1).strip(), m.group(2).strip()
    return None


INLINE = re.compile(
    r'(?<=[.;\])])\s+(?=[A-Z€][A-Z0-9\x27’€\-\.]{1,30}\s*,\s*(?:'
    + POS_MAIN + r'|71\.|Ji\.|«\.|\[))'
)

# Observed OCR text -> intended letters. Corrections are accepted only when
# the resulting word occurs in the source vocabulary and fits alphabetically.
CONFUSIONS = [
    ('ii', 'h'), ('1i', 'h'), ('li', 'h'), ('il', 'h'), ('ji', 'h'),
    ('1l', 'h'), ('ll', 'h'), ('vv', 'w'), ('rn', 'm'), ('cl', 'd'),
    ('1', 'h'), ('1', 'i'), ('1', 'l'), ('0', 'o'), ('5', 's'),
    ('6', 'g'), ('6', 'e'), ('8', 'b'), ('4', 'a'),
    ('i', 'l'), ('l', 'i'), ('n', 'h'), ('u', 'a'), ('a', 'u'),
    ('o', 'a'), ('o', 'e'), ('c', 'e'), ('e', 'o'), ('e', 'c'),
    ('v', 'u'), ('j', 'i'), ('f', 't'), ('6', 'o'),
]
CONF = collections.defaultdict(list)
for observed, intended in CONFUSIONS:
    CONF[observed[0]].append((observed, intended))


class Vocabulary:
    def __init__(self, paths):
        self.freq = collections.Counter()
        self.heads = collections.Counter()
        for path, _ in paths:
            with open(path, encoding='utf8', errors='replace') as f:
                for line in f:
                    self.freq.update(re.findall(r'(?<![A-Za-z])[a-z]{2,}(?![A-Za-z])', line))
                    d = split_entry(line)
                    if d:
                        k = norm_head(d[0])
                        if re.fullmatch('[a-z]{2,}', k) and re.fullmatch("[A-Z][A-Z" + re.escape(ACC) + "]+", plain(d[0])):
                            self.heads[k] += 1
        self.words = {w for w, n in self.freq.items() if n >= 3}
        self.words.update(w for w, n in self.freq.items() if n >= 2 and self.heads[w] >= 2)
        self.words.update(['a', 'i', 'o'])
        self.cache = {}

    def known(self, key):
        if key in self.words:
            return True
        if '-' in key and re.fullmatch(r'[a-z]+(?:-[a-z]+)+', key):
            return all(part in self.words for part in key.split('-'))
        return False

    def variants(self, raw):
        if raw in self.cache:
            return self.cache[raw]
        s = plain(raw).replace('€', 'C').replace('£', 'C')
        s = re.sub('[' + re.escape(ACC) + ']', '', s).lower()
        s = re.sub(r'\s+', '', s)
        s = s.replace('.\\', 'a').replace('>a', 'a').replace('^', '')
        s = re.sub(r'\.(?=[a-z])', '', s)
        s = s.replace('"', '')
        found = {}

        def walk(i, out, changes):
            if changes > 3:
                return
            if i == len(s):
                if self.known(out) and re.fullmatch(r'[a-z]+(?:-[a-z]+)*', out):
                    found[out] = min(changes, found.get(out, 99))
                return
            c = s[i]
            walk(i + 1, out + c, changes)
            if not c.isalpha() and c != '-':
                # Irregular internal punctuation can be OCR debris.
                if c not in '0123456789':
                    walk(i + 1, out, changes + 1)
            for observed, intended in CONF.get(c, ()):
                if s.startswith(observed, i):
                    walk(i + len(observed), out + intended, changes + 1)

        if 0 < len(s) <= 32:
            # Bound the search for long, compound headwords by correcting parts.
            if '-' in s:
                parts = []
                for part in s.split('-'):
                    if self.known(part):
                        parts.append((part, 0))
                    else:
                        vs = self.variants(part)
                        if len(vs) != 1:
                            parts = []
                            break
                        parts.append(next(iter(vs.items())))
                if parts:
                    key = '-'.join(p for p, _ in parts)
                    changes = sum(n for _, n in parts)
                    if changes <= 3:
                        found[key] = changes
            elif len(s) <= 16:
                walk(0, '', 0)
            else:
                walk(0, '', 1)
        self.cache[raw] = found
        return found


def obvious_junk(key):
    for part in key.split('-'):
        if (len(part) >= 3 and not re.search('[aeiouy]', part)) or 'vv' in part:
            return True
        if re.search(r'iii|ii[bcdfghjklmnpqrstvwxz]', part):
            return True
    return False


def distinctive_correction(original, corrected):
    # Correct clean-looking words only for characteristic OCR ligature errors.
    variants = {original}
    for _ in range(2):
        added = set()
        for word in variants:
            for observed, intended in [('ii', 'h'), ('vv', 'w'), ('li', 'h'),
                                       ('rn', 'm'), ('cl', 'd')]:
                start = 0
                while True:
                    i = word.find(observed, start)
                    if i < 0:
                        break
                    added.add(word[:i] + intended + word[i + len(observed):])
                    start = i + 1
        variants.update(added)
    return corrected in variants and corrected != original


def head_like(head):
    letters = [c for c in head if c.isalpha()]
    if not letters or len(head) > 40:
        return False
    upper = sum(c.isupper() for c in letters)
    return upper / len(letters) >= .7 and (upper >= 2 or len(letters) == 1)


def parse(path, letters, vocab):
    lines = []
    with open(path, encoding='utf8', errors='replace') as f:
        for idx, line in enumerate(f):
            line = line.rstrip('\n')
            if is_header(line):
                continue
            for part in INLINE.split(line):
                lines.append((idx, part))

    detected = [split_entry(line) for _, line in lines]
    anchors = []
    for j, d in enumerate(detected):
        if not d:
            continue
        h = d[0]
        k = re.sub(r'\s+', '', norm_head(h))
        if h[:1].isupper() and head_like(h) and ' ' not in h.strip() and vocab.known(k) and k[0] in letters:
            anchors.append((j, alpha(k)))
    positions = [j for j, _ in anchors]

    entries = []
    cur = None
    stats = collections.Counter()

    def close():
        nonlocal cur
        if cur is not None:
            entries.append(cur)
        cur = None

    for j, (idx, line) in enumerate(lines):
        d = detected[j]
        if d:
            head, rest = d
            p = bisect.bisect_left(positions, j)
            near = [a for _, a in anchors[max(0, p - 10):p + 10]]
            counts = collections.Counter(a[0] for a in near)
            local = counts.most_common(1)[0][0] if counts else ''
            near = [a for a in near if a[0] == local]
            ordered = sorted(near)
            lo = ordered[1] if len(ordered) > 3 else (ordered[0] if ordered else '')
            hi = ordered[-2] if len(ordered) > 3 else (ordered[-1] if ordered else '')

            immediate = [a for _, a in anchors[max(0, p - 3):p + 3]]

            def consistent(k, strict=False):
                a = alpha(k)
                if not a or a[0] not in letters or not near:
                    return False
                # At the beginning or end of a letter, the majority of neighbors
                # may belong to the preceding or following letter.
                if a[0] != local and any(a[0] == n[0] and a[:min(2, len(a))] == n[:min(2, len(a))] for n in immediate):
                    return True
                if a[0] != local:
                    return False
                if not strict:
                    if len(a) < 2 or any(a[:2] == n[:2] for n in near):
                        return True
                    # Rare prefixes are valid when the word fits between its
                    # immediate alphabetical neighbors.
                    before = [x for _, x in anchors[max(0, p - 2):p] if x[0] == a[0]]
                    after = [x for _, x in anchors[p:p + 2] if x[0] == a[0]]
                    return bool(before and after and min(before) <= a <= max(after))
                if lo[:2] <= a[:2] <= hi[:2]:
                    return True
                return any(a[:3] == n[:3] for n in near)

            h = re.sub(r'^[^\w€£]+', '', head.strip())
            upper = head_like(h)
            title = bool(re.fullmatch(r"[A-Z][a-z]+(?:-[a-z]+)?", h)) and not upper
            key = None
            aliases = []
            status = 'exact'

            if upper or title:
                compact = re.sub(r'\s*-\s*', '-', re.sub(r'\s+', '', norm_head(h)))
                valid = bool(re.fullmatch(r'[a-z]+(?:-[a-z]+)*', compact))
                if valid and vocab.known(compact) and consistent(compact, strict=title):
                    key = compact
                    if ' ' in h:
                        status = 'joined'

                if not key and upper and near:
                    alternatives = re.split(r'\s*,\s*|\s+or\s+', h)
                    if len(alternatives) == 2:
                        alts = [norm_head(x) for x in alternatives]
                        if all(vocab.known(x) and consistent(x) for x in alts):
                            key, aliases = alts[0], alts[1:]

                if not key and upper and near:
                    candidates = [h]
                    # Lowercase debris before an otherwise readable capital word.
                    m = re.match(r'^[a-z]{1,3}([A-Z].*)$', h)
                    if m:
                        candidates.append(m.group(1))
                    matches = {}
                    for candidate_index, candidate in enumerate(candidates):
                        variants = vocab.variants(candidate)
                        for w, cost in variants.items():
                            if consistent(w, strict=True):
                                clean_head = bool(re.fullmatch("[A-Z][A-Z" + re.escape(ACC) + r"\-]*", plain(candidate)))
                                if clean_head and candidate_index == 0 and not distinctive_correction(compact, w):
                                    continue
                                cost += candidate_index
                                matches[w] = min(cost, matches.get(w, 99))
                    if matches:
                        ranked = sorted(matches.items(), key=lambda x: (x[1], -vocab.freq[x[0]], x[0]))
                        best, cost = ranked[0]
                        dominant = (len(ranked) > 1 and ranked[1][1] == cost
                                    and vocab.freq[best] >= 20 * max(1, vocab.freq[ranked[1][0]]))
                        if len(ranked) == 1 or ranked[1][1] > cost or dominant:
                            key = best
                            status = 'corrected'

                if not key and upper and valid and consistent(compact):
                    # Preserve historical words that are themselves consistently written.
                    clean_caps = bool(re.fullmatch('[A-Z][A-Z' + re.escape(ACC) + r'\-]*', plain(h)))
                    if clean_caps and not obvious_junk(compact):
                        key = compact

                if not key and len(compact) == 1 and compact in ('a', 'i', 'o') and compact in letters:
                    key = compact

            if not key and upper:
                legacy = LEGACY.match(line)
                if legacy and legacy.group(1) == head:
                    k = norm_head(head)
                    if (re.fullmatch(r'[a-z]{2,}(?:-[a-z]+)*', k)
                            and consistent(k) and not obvious_junk(k)
                            and vocab.freq[k] + vocab.heads[k] >= 1):
                        # Recover the original boundary detection for entries whose
                        # grammatical description is written out in full.
                        if rest == legacy.group(3):
                            key = k

            if key:
                close()
                cur = {'key': key, 'lines': [rest], 'idx': idx, 'aliases': aliases,
                       'raw': h, 'status': status}
                stats[status] += 1
                continue

            if upper and POS_START.match(rest) and len(re.sub('[^A-Za-z]', '', h)) >= 2:
                close()
                stats['unrecognized'] += 1
                continue

        if cur is not None and re.match(r"^[A-Z][A-Z\x27^.-]{2,}\s*[,.]\s+", line):
            close()
            continue
        if cur is not None:
            cur['lines'].append(line)
            if len(cur['lines']) > 1200:
                close()
    close()
    return entries, stats


def build(paths):
    vocab = Vocabulary(paths)
    result = collections.defaultdict(list)
    stats = collections.Counter()
    changes = []
    for path, letters in paths:
        entries, parsed = parse(path, letters, vocab)
        stats.update(parsed)
        stats['detected'] += len(entries)
        for i, e in enumerate(entries):
            key = e['key']
            k = alpha(key)
            if not re.fullmatch(r'[a-z]+(?:-[a-z]+)*', key):
                stats['bad_key'] += 1
                continue
            near = [alpha(entries[j]['key']) for j in range(max(0, i - 5), min(len(entries), i + 6)) if j != i]
            ordered_neighbor = (0 < i < len(entries) - 1
                                and alpha(entries[i - 1]['key']) <= k <= alpha(entries[i + 1]['key']))
            if (sum(o[:1] == k[:1] for o in near) < min(3, len(near))
                    or not (ordered_neighbor or any(len(os.path.commonprefix([o, k])) >= min(2, len(k)) for o in near))):
                stats['out_of_order'] += 1
                continue
            text = re.sub(r'[ \t]{2,}', ' ', repair(clean(e['lines']), vocab))
            if not good(text):
                stats['unclean'] += 1
                continue
            for kk in [key] + e['aliases']:
                value = kk.upper() + ', ' + text
                if value not in result[kk]:
                    result[kk].append(value)
            stats['kept'] += 1
            if e['status'] != 'exact':
                changes.append((e['raw'], key, e['status']))

    build.changes = changes
    return {k: '\n\n'.join(v) for k, v in sorted(result.items())}, dict(stats)


if __name__ == '__main__':
    import gzip
    import json
    import sys

    if len(sys.argv) != 4:
        raise SystemExit('Usage: python3 parse_webster.py uc1.txt uc2.txt OUTPUT_WEBSTER_DIR')
    dictionary, summary = build([(sys.argv[1], 'abcdefghi'), (sys.argv[2], 'ijklmnopqrstuvwxyz')])
    os.makedirs(sys.argv[3], exist_ok=True)
    for letter in 'abcdefghijklmnopqrstuvwxyz':
        chunk = {k: v for k, v in dictionary.items() if k[0] == letter}
        raw = json.dumps(chunk, ensure_ascii=False, separators=(',', ':')).encode('utf8')
        with open(os.path.join(sys.argv[3], letter + '.json.gz'), 'wb') as f:
            with gzip.GzipFile(filename='', mode='wb', fileobj=f, mtime=0) as z:
                z.write(raw)
    print(json.dumps({'webster': len(dictionary), 'webster_stats': summary}))
