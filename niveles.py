"""Agrega al relieve versiones reducidas por promedio, para que no salga ruido al ver todo el país."""
import base64, io, json, math, os
from PIL import Image
def my(l): return math.log(math.tan(math.pi/4+l*math.pi/360))
def inv(m): return (2*math.atan(math.exp(m))-math.pi/2)*180/math.pi
def niveles(orig,ruta):
    s=open(orig).read(); R=json.loads(s[s.index('=')+1:].rstrip().rstrip(';'))
    ims=[Image.open(io.BytesIO(base64.b64decode(r['url'].split(',')[1]))).convert('RGB') for r in R]
    fondo,tiras=R[0],R[1:]; W=ims[1].width; H=sum(i.height for i in ims[1:]); todo=Image.new('RGB',(W,H)); y=0
    for i in ims[1:]: todo.paste(i,(0,y)); y+=i.height
    c=[tiras[0]['c'][0],tiras[0]['c'][1],tiras[-1]['c'][2],tiras[-1]['c'][3]]; t,u=my(c[0][1]),my(c[2][1]); ex=[]
    for f,q in ((8,82),(4,72),(2,50)):
        w,h=W//f,round(H/f); im=todo.resize((w,h),Image.BOX)
        for a,b in ([(0,h)] if h<=4000 else [(0,h//2),(h//2,h)]):
            o=io.BytesIO(); im.crop((0,a,w,b)).save(o,'WEBP',quality=q,method=6); la,lb=inv(t+(u-t)*a/h),inv(t+(u-t)*b/h)
            ex.append({'url':'data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode(),'c':[[c[0][0],la],[c[1][0],la],[c[1][0],lb],[c[0][0],lb]],'n':f,'w':w})
    for r in tiras: r['n']=1; r['w']=W
    open(ruta,'w').write('const RELIEVE='+json.dumps([fondo]+ex+tiras,separators=(',',':'))+';\n'); print(ruta,os.path.getsize(orig),os.path.getsize(ruta))
if __name__ == "__main__":
    import sys
    for r in sys.argv[1:]:  # python niveles.py aire/relieve.js
        if '"n":' in open(r).read(4000000): print(r, "ya tiene niveles")
        else: niveles(r, r)
