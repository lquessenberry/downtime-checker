import os
import zipfile, struct, zlib, json, re, collections
z=zipfile.ZipFile(os.path.join(os.environ.get('KJV_DICTIONARY_SOURCE','.'),'WLC.zip'))
p='modules/texts/ztext/wlc/ot.'
bzs=z.read(p+'bzs'); bzz=z.read(p+'bzz')
# SWORD zText block index: offset uint32, size uint32
out=[]
for i in range(0,len(bzs),12):
 off,size,rawsize=struct.unpack('<III',bzs[i:i+12])
 if size: out.append(zlib.decompress(bzz[off:off+size]).decode('utf8'))
t=''.join(out)
open(os.path.join(os.environ.get('KJV_DICTIONARY_SOURCE','.'),'wlc.txt'),'w').write(t)
print(len(out),len(t))
print(t[:1500])
