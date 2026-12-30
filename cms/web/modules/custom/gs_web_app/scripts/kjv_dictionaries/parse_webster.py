import os
import re, json, collections, os, unicodedata

ACC = "'"+chr(96)+"’‘´"
def norm_head(h):
    h = unicodedata.normalize('NFKD', h)
    h = ''.join(c for c in h if not unicodedata.combining(c))
    return ''.join(c for c in h if c not in ACC).strip().lower()

HEAD = re.compile(r"^\s*([A-Z][A-Z" + ACC + r"\-]+)\s*([,.;])?\s+(.*)$")
POSRE = r"(?:n\.|a\.|v\.|V\.|r\.|adv\.|prep\.|pron\.|conj\.|exclam\.|interj\.|pp\.|ppr\.|pret\.|part\.|pl\.)"
POS = re.compile("^(?:" + POSRE + r"|\[|[a-z])")
RUNNING = re.compile(r"^\s*[A-Z]{2,4}\s+[A-Z]{2,4}\s*$")

def detect(line):
    m = HEAD.match(line)
    if not m: return None
    raw, punct, rest = m.groups()
    letters = re.sub(r"[^A-Za-z]", '', raw)
    if len(letters)<2 or raw.endswith('-'): return None
    if not punct and not re.match("^(?:" + POSRE + r"|\[)", rest): return None
    if not POS.match(rest): return None
    return raw, rest

def clean(lines):
    paras=[]; para=''
    for l in lines:
        l=re.sub(r'\s+',' ',l.strip())
        if not l: continue
        if RUNNING.match(l) or re.fullmatch(r'\d{1,4}',l) or re.fullmatch(r'[A-Z]{3}',l): continue
        if not para:
            para=l
        elif re.match(r'^\d{1,2}[.,]\s+[A-Z]',l):
            paras.append(para);para=l
        elif re.search(r'[A-Za-z]-$',para) and re.match(r'[a-z]',l):
            para=para[:-1]+l
        else:
            para+=' '+l
    if para: paras.append(para)
    text='\n'.join(paras)
    text=re.sub(r'\s+([,;:.!?])',r'\1',text)
    return text

COMMON={'the','of','a','to','and','in','or','is','as','that','which','by','for','with','from','an','be','it','on','are','not','see','this','its'}
PUNCT = set(".,;:'’‘\"“”!?()[]-—/&=*")
def good(text):
    tokens=text.split()
    if len(tokens)<3 or len(text)<12: return False
    bad=sum(1 for c in text if not (c.isalnum() or c.isspace() or c in PUNCT))
    if bad/len(text)>0.025: return False
    junk=sum(1 for t in tokens if any(c in '<>{}|^~' for c in t) or (any(c.isdigit() for c in t) and any(c.isalpha() for c in t)) or (len(t)>=4 and not re.search(r'[aeiouyAEIOUY]',t)))
    if junk/len(tokens)>0.06: return False
    words=re.findall(r'[a-z]+',text)
    return any(w in COMMON for w in words) or len(tokens)<8

def parse(path,letters):
    entries=[];cur=None
    for idx,line in enumerate(open(path,encoding='utf-8',errors='replace')):
        d=detect(line)
        if not d and cur and re.match(r'^[A-Z][A-Z\x27^.-]{2,}\s*[,.]\s+',line):
            entries.append(cur);cur=None
            continue
        if d:
            raw,rest=d;key=norm_head(raw)
            if cur: entries.append(cur)
            cur=None
            if key and key[0] in letters:
                cur={'key':key,'raw':raw,'lines':[rest],'idx':idx}
            continue
        if cur:
            cur['lines'].append(line)
            if len(cur['lines'])>700:
                entries.append(cur);cur=None
    if cur: entries.append(cur)
    return entries

def alpha(k): return re.sub('[^a-z]','',k)

def build(paths):
    result=collections.defaultdict(list);stats=collections.Counter()
    for path,letters in paths:
        es=parse(path,letters); stats['detected']+=len(es)
        for i,e in enumerate(es):
            key=e['key'];k=alpha(key)
            if not re.fullmatch(r"[a-z]+(?:-[a-z]+)*",key):
                stats['bad_key']+=1;continue
            neigh=[alpha(es[j]['key']) for j in range(max(0,i-5),min(len(es),i+6)) if j!=i]
            if sum(1 for o in neigh if o[:1]==k[:1])<min(3,len(neigh)) or not any(len(os.path.commonprefix([o,k]))>=min(2,len(k)) for o in neigh):
                stats['out_of_order']+=1;continue
            text=clean(e['lines'])
            if not good(text):
                stats['unclean']+=1;continue
            value=''.join(c for c in e['raw'] if c not in ACC)+', '+text
            if value not in result[key]: result[key].append(value)
            stats['kept']+=1
    return {k:('\n\n'.join(v)) for k,v in sorted(result.items())},dict(stats)

