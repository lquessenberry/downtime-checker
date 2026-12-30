import os
import re, collections, unicodedata, json
from parse_hebrew import parse_hebrew

AYIN=chr(96)
letters=list('אבגדהוזחטיכךלמםנןסעפףצץקרשת')
codes=["'",'b','g','d','h','v','z','H','T','y','k','k','l','m','m','n','n','c',AYIN,'p','p','C','C','q','r','s','t']
assert len(letters)==len(codes)
MAP=dict(zip(letters,codes))

def collapse(s): return re.sub(r'(.)\1+',r'\1',s)

def norm_trans(s):
    s=s.lower()
    s=s.replace('pph','ph')
    tokens=re.findall(r'ts|ch|th|sh|ph|.',s)
    dig={'ts':'C','ch':'H','th':'t','sh':'shS','ph':'p','t':'T','w':'v'}
    out=[]
    for i,tok in enumerate(tokens):
        if tok in 'aeiou \t,.;-': 
            continue
        # Doubled adjacent consonant indicates gemination, not a second Hebrew letter.
        if i>0 and tok==tokens[i-1] and tok not in ("'",AYIN):
            continue
        if tok=='sh':
            out.append('s')
        else:
            out.append(dig.get(tok,tok))
    return ''.join(out)

def consonants(word):
    return ''.join(c for c in word if 'א'<=c<='ת')

def strip_cant(word):
    return unicodedata.normalize('NFC',''.join(c for c in word if not (0x0591<=ord(c)<=0x05AF or ord(c) in (0x05BD,0x05BF,0x05C4,0x05C5))))

# Hebrew vowel points to approximate vowel sounds.
VOWELS={
'\u05B0':'', '\u05B1':'e','\u05B2':'a','\u05B3':'o','\u05B4':'i','\u05B5':'e',
'\u05B6':'e','\u05B7':'a','\u05B8':'a','\u05B9':'o','\u05BA':'o','\u05BB':'u','\u05C7':'o'
}
def vowel_seq(s):
 return re.sub(r'(.)\1+',r'\1',s)

def trans_vowels(s):
 return vowel_seq(''.join(c for c in s.lower() if c in 'aeiou'))

def heb_vowels(s):
 return vowel_seq(''.join(VOWELS.get(c,'') for c in s))

def match(h):
    import difflib
    text=open(os.path.join(os.environ.get('KJV_DICTIONARY_SOURCE','.'),'wlc.txt'),encoding='utf8').read()
    text=re.sub(r'<[^>]*>',' ',text)
    words=re.findall(r'[\u05d0-\u05ea\u0591-\u05bd\u05bf-\u05c2\u05c4-\u05c7]+(?:/[\u05d0-\u05ea\u0591-\u05bd\u05bf-\u05c2\u05c4-\u05c7]+)*',text)
    index=collections.defaultdict(collections.Counter)
    for w,c in collections.Counter(words).items():
        parts={w.replace('/','')}
        if '/' in w:
            ps=w.split('/')
            parts.add(ps[-1])
        for part in parts:
            k=''.join(MAP.get(ch,'') for ch in part)
            if k and part and 'א'<=part[0]<='ת':index[k.replace('t','T')][strip_cant(part)]+=c
    matched=0
    for e in h.values():
        tr=e['translit']
        if re.search(r'[\s,;.]',tr) or 'x' in tr:
            continue
        tr2=tr.replace('-','')
        exact_k=norm_trans(tr2)
        k=exact_k.replace('t','T')
        opts=index.get(k)
        if not opts:continue
        tv=trans_vowels(tr2)
        scored=[]
        for form,c in opts.items():
            hv=heb_vowels(form)
            sim=difflib.SequenceMatcher(None,tv,hv).ratio() if (tv or hv) else 1
            fk=''.join(MAP.get(ch,'') for ch in form)
            scored.append((sim + (0.15 if fk==exact_k else 0),c,form))
        scored.sort(reverse=True)
        score,c,form=scored[0]
        hv=heb_vowels(form)
        sim=difflib.SequenceMatcher(None,tv,hv).ratio() if (tv or hv) else 1
        if sim<0.67:continue
        e['lemma']=form
        matched+=1
    return matched

