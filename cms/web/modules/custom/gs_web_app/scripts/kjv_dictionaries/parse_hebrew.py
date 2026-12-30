import os
import re, collections, json

def parse_hebrew():
    raw=open(os.path.join(os.environ.get('KJV_DICTIONARY_SOURCE','.'),'StrongsHebrew/modules/lexdict/rawld/strongshebrew/strongshebrew.dat'),'rb').read()
    raw=raw.replace(bytes([38,138]),b'&c.')
    entries={}
    anomalies=[]
    for m in re.finditer(rb'(?m)^\$\$T(\d+)\r?\n(.*?)(?=^\$\$T|\Z)',raw,re.S):
        n=int(m.group(1))
        chunk=m.group(2)
        try: s=chunk.decode('utf8')
        except UnicodeDecodeError: s=chunk.decode('cp1252',errors='replace')
        lines=s.replace('\r','').strip().splitlines()
        if not lines: continue
        idx=1 if lines[0].startswith(chr(92)) else 0
        head=lines[idx].strip()
        hm=re.match(r'(\d+)\s*(.*)',head)
        if not hm or (int(hm.group(1))!=n and n!=8483):
            anomalies.append((n,lines));continue
        fields=re.split(r'\s{2,}',hm.group(2).strip())
        translit=fields[0] if fields else ''
        pron=' '.join(fields[1:])
        refs=[]
        body=[]
        for l in lines[idx+1:]:
            rm=re.match(r'\s*see (HEBREW|GREEK) for ([\d, ]+)\s*$',l)
            if rm:
                for num in re.findall(r'\d+',rm.group(2)):
                    refs.append(('H' if rm.group(1)=='HEBREW' else 'G')+str(int(num)))
            else: body.append(l.strip())
        text=' '.join(' '.join(body).split())
        # Add cross-reference identifiers to matching numbers in remaining order.
        cursor=0
        def addref(refpart):
            nonlocal cursor,refs
            needed=list(refs)
            def sub(mm):
                num=str(int(mm.group(0)))
                for j,r in enumerate(needed):
                    if r[1:]==num:
                        needed.pop(j)
                        return r
                return mm.group(0)
            return re.sub(r'(?<![\w])0*\d+(?![\w])',sub,refpart)
        # Only the etymology and explicit comparison references are linked.
        segs=text.split(':--',1)
        first=segs[0]
        kjv=segs[1].strip() if len(segs)>1 else ''
        first=addref(first)
        kjv=re.sub(r'(?i)\b(compare|see|from)\s+([\d, andor]+)',lambda q:q.group(1)+' '+addref(q.group(2)),kjv)
        if ';' in first:
            deriv,definition=first.split(';',1)
            deriv=deriv.strip()+';';definition=definition.strip()
        else:
            deriv='';definition=first.strip().rstrip(':').strip()
        entries['H'+str(n)]={'id':'H'+str(n),'language':'hebrew','lemma':'','translit':translit,'pronunciation':pron,'derivation':deriv,'strongs_def':definition,'kjv_def':kjv}
    return entries,anomalies

