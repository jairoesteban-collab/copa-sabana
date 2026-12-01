import numpy as np, base64, io, asyncio
from PIL import Image
from playwright.async_api import async_playwright
# logo: desde el original (fondo negro) -> transparente por luminancia
im=Image.open('/mnt/project/SABANA__Logotipo__Sabores_Caseritos_Color.png').convert('RGB')
a=np.asarray(im).astype(float); lum=a.max(axis=2)
alpha=np.clip((lum-6)/(60-6),0,1)
rgba=np.dstack([a,alpha*255]).astype('uint8'); lg=Image.fromarray(rgba,'RGBA')
lg=lg.crop(lg.getbbox()); lg=lg.resize((620,int(620*lg.height/lg.width)),Image.LANCZOS)
buf=io.BytesIO(); lg.save(buf,'PNG'); LOGO=base64.b64encode(buf.getvalue()).decode()
COPA='''<svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#FFC400"/><stop offset=".5" stop-color="#FFE45C"/><stop offset="1" stop-color="#F2A900"/></linearGradient></defs>
<path d="M62 70 C10 70 6 150 66 168" fill="none" stroke="#F2A900" stroke-width="16" stroke-linecap="round"/>
<path d="M238 70 C290 70 294 150 234 168" fill="none" stroke="#F2A900" stroke-width="16" stroke-linecap="round"/>
<path d="M58 40 H242 C242 150 214 218 150 232 C86 218 58 150 58 40 Z" fill="url(#g)" stroke="#B87A00" stroke-width="6" stroke-linejoin="round"/>
<path d="M84 56 C86 130 104 176 128 196" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="10" stroke-linecap="round"/>
<polygon points="150,78 161,106 192,108 168,127 176,157 150,140 124,157 132,127 108,108 139,106" fill="#E63946" stroke="#9c1c28" stroke-width="3" stroke-linejoin="round"/>
<rect x="134" y="230" width="32" height="56" fill="#F2A900" stroke="#B87A00" stroke-width="5"/>
<path d="M92 340 H208 L196 296 H104 Z" fill="#1D5BA3" stroke="#134076" stroke-width="6" stroke-linejoin="round"/>
<rect x="80" y="340" width="140" height="26" rx="6" fill="#1D5BA3" stroke="#134076" stroke-width="6"/>
<rect x="100" y="347" width="100" height="6" rx="3" fill="#FFD60A"/>
</svg>'''
HTML=f'''<html><head><meta charset=utf-8><style>
*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;background:#FFF8E7;font-family:Inter,Arial,sans-serif;position:relative;overflow:hidden}}
.b{{position:absolute;left:0;right:0;height:34px}}.t{{top:0;background:#E63946}}.u{{bottom:0;background:#1D5BA3}}
.s{{position:absolute;left:0;right:0;height:8px;background:#FFD60A}}
.L{{position:absolute;left:60px;top:56px;height:262px;width:auto}}
h1{{position:absolute;left:60px;top:328px;margin:0;font-weight:900;font-size:78px;line-height:.98;text-transform:uppercase;color:#E63946;text-shadow:5px 5px 0 #FFD60A;width:700px}}
p{{position:absolute;left:62px;top:512px;margin:0;font-size:36px;font-weight:800;color:#1D5BA3}}
.C{{position:absolute;right:70px;top:70px;width:400px;height:500px}}.C svg{{width:100%;height:100%}}
</style></head><body><div class=b style="top:0;background:#E63946"></div><div class=s style="top:34px"></div>
<img class=L src="data:image/png;base64,{LOGO}"><h1>La Copa<br>Sabana</h1><p>Elige el plato campe&oacute;n en 1 minuto</p>
<div class=C>{COPA}</div><div class=s style="bottom:34px"></div><div class=b style="bottom:0;background:#1D5BA3"></div></body></html>'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1200,'height':630}); await pg.set_content(HTML); await pg.wait_for_timeout(400)
        await pg.screenshot(path='og_full.png'); await b.close()
asyncio.run(main())
Image.open('og_full.png').convert('RGB').save('../og-copa-sabana.jpg','JPEG',quality=88,optimize=True)
