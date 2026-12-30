#!/usr/bin/env python3
"""Build KJV reader dictionaries exclusively from public-domain and CC0 sources.

Usage: python3 build_dictionaries.py SOURCE_DIR OUTPUT_DIR
SOURCE_DIR contains strongsgreek.xml, StrongsHebrew/... (extracted zip),
WLC.zip, uc1.txt and uc2.txt. See data/kjv_study/SOURCES.md.
"""
import collections, gzip, json, os, re, shutil, sys, unicodedata
import xml.etree.ElementTree as ET

source=os.path.abspath(sys.argv[1])
output=os.path.abspath(sys.argv[2])
os.environ['KJV_DICTIONARY_SOURCE']=source
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))

from parse_hebrew import parse_hebrew
from match_hebrew import match
from parse_webster import build

def norm(s):
    return ' '.join(unicodedata.normalize('NFC',s or '').split())

def content(el):
    if el.tag=='greek':
        return el.attrib.get('unicode','')
    if el.tag=='strongsref':
        nums=re.findall(r'\d+',el.attrib.get('strongs',''))
        prefix='H' if el.attrib.get('language')=='HEBREW' else 'G'
        return ', '.join(prefix+str(int(n)) for n in nums)
    if el.tag=='pronunciation':
        return el.attrib.get('strongs','')
    s=el.text or ''
    for c in el:
        s+=content(c)+(c.tail or '')
    return s

def greek():
    out={}
    root=ET.parse(os.path.join(source,'strongsgreek.xml')).getroot()
    for e in root.find('entries'):
        n=int(e.attrib['strongs']);gid='G'+str(n)
        gs=e.findall('greek')
        if not gs: continue
        gs=[];ps=[]
        for c in e:
            if c.tag in ('strongs_derivation','strongs_def','kjv_def'):break
            if c.tag=='greek':gs.append(c)
            if c.tag=='pronunciation':ps.append(c)
        if not gs:gs=e.findall('greek')[:1]
        fields={'derivation':'','strongs_def':'','kjv_def':''}
        names={'strongs_derivation':'derivation','strongs_def':'strongs_def','kjv_def':'kjv_def','strongsref':'kjv_def'}
        last='kjv_def'
        seen_def=False
        for c in e:
            if c.tag in ('strongs','greek','pronunciation') and not seen_def:
                continue
            seen_def=True
            key=names.get(c.tag,last)
            fields[key]+=content(c)+(c.tail or '')
            last=key
        fields={k:norm(v) for k,v in fields.items()}
        fields['kjv_def']=re.sub(r'^[\s:\-]+','',fields['kjv_def'])
        out[gid]={'id':gid,'language':'greek',
          'lemma':norm(normspace.join([g.attrib.get('unicode','') for g in gs])),
          'translit':', '.join(g.attrib.get('translit','') for g in gs),
          'pronunciation':', '.join(p.attrib.get('strongs','') for p in ps if p.attrib.get('strongs')),
          **fields}
    return out

normspace=', '

def save(rel,data):
    p=os.path.join(output,rel)
    os.makedirs(os.path.dirname(p),exist_ok=True)
    raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf8')
    with open(p,'wb') as f:
        with gzip.GzipFile(filename='',mode='wb',fileobj=f,mtime=0) as z:
            z.write(raw)

g=greek()
h,anomalies=parse_hebrew()
if anomalies: raise SystemExit('Unparsed Hebrew entries: '+str([a[0] for a in anomalies]))
matched=match(h)
w,stats=build([(os.path.join(source,'uc1.txt'),'abcdefghi'),(os.path.join(source,'uc2.txt'),'ijklmnopqrstuvwxyz')])

index=collections.defaultdict(lambda:collections.defaultdict(list))
for entries in (g,h):
  for e in entries.values():
    words=set(re.findall(r"[a-z]+(?:'[a-z]+)*",(e['kjv_def']+' '+e['strongs_def']).lower()))
    for word in words:
        index[word[0]][word].append([e['id'],e['language']])

for sub in ('strongs','webster'):
    p=os.path.join(output,sub)
    if os.path.isdir(p):shutil.rmtree(p)

save('strongs/greek.json.gz',g)
save('strongs/hebrew.json.gz',h)
for c in sorted(index):
    save('strongs/english-index/'+c+'.json.gz',dict(sorted(index[c].items())))
for c in sorted(set(k[0] for k in w)):
    save('webster/'+c+'.json.gz',{k:v for k,v in sorted(w.items()) if k[0]==c})
print(json.dumps({'greek':len(g),'hebrew':len(h),'hebrew_script':matched,'webster':len(w),'webster_stats':stats}))
