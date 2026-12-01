import sys, base64, io, segno, asyncio
from playwright.async_api import async_playwright
URL="https://jairoesteban-collab.github.io/copa-sabana/"
LOGO=base64.b64encode(open("../img/logo.png","rb").read()).decode()
def qr_svg():
    q=segno.make(URL,error="m"); buf=io.BytesIO(); q.save(buf,kind="svg",scale=1,border=1,dark="#111",xmldecl=False,svgns=True,nl=False,omitsize=True); return buf.getvalue().decode()
CSS="""@page{size:A4;margin:0}*{box-sizing:border-box}
body{margin:0;width:210mm;height:297mm;background:#FFF8E7;font-family:Inter,'Helvetica Neue',Arial,sans-serif;color:#1c1c1c;position:relative;overflow:hidden}
.band{position:absolute;left:0;right:0;height:14mm}.top{top:0;background:#E63946}.bot{bottom:0;background:#1D5BA3}
.stripe{position:absolute;left:0;right:0;height:3mm;background:#FFD60A}
.c{position:absolute;left:0;right:0;text-align:center}
h1{margin:0;font-weight:900;text-transform:uppercase;color:#E63946;text-shadow:1.2mm 1.2mm 0 #FFD60A;line-height:1}
.logo{width:90mm}"""
def sign_qr():
    return f"""<html><head><meta charset=utf-8><style>{CSS}
.qr{{width:104mm;height:104mm;background:#fff;border:3mm solid #1D5BA3;border-radius:6mm;padding:3mm;margin:0 auto}}.qr svg{{width:100%;height:100%;display:block}}
.p{{font-size:7.2mm;font-weight:700;margin:0}}</style></head><body>
<div class=band style="top:0;background:#E63946"></div><div class=stripe style="top:14mm"></div>
<div class=c style="top:24mm"><img class=logo src="data:image/png;base64,{LOGO}"></div>
<div class=c style="top:78mm"><h1 style="font-size:17mm">Elige el plato<br>campe&oacute;n</h1></div>
<div class=c style="top:118mm"><p class=p>Escanea, toca tu plato favorito<br>y mira c&oacute;mo va la Copa Sabana</p></div>
<div class=c style="top:146mm"><div class=qr>{qr_svg()}</div></div>
<div class=c style="top:276mm;font-size:5mm;font-weight:800;color:#fff;letter-spacing:.3mm"></div>
<div class=c style="top:268mm"><p style="font-size:5.6mm;font-weight:800;color:#1D5BA3;margin:0">2 minutos &middot; Sin nombre &middot; Un voto por duelo</p></div>
<div class=band style="bottom:0;background:#1D5BA3"></div><div class=stripe style="bottom:14mm"></div>
</body></html>"""
def sign_campeon(nombre, img_b64, ejemplo=False):
    tag='<div style="position:absolute;right:8mm;top:20mm;transform:rotate(8deg);background:#fff;border:1mm solid #E63946;color:#E63946;font-weight:900;padding:2mm 5mm;font-size:7mm">EJEMPLO</div>' if ejemplo else ''
    return f"""<html><head><meta charset=utf-8><style>{CSS}
.ph{{width:160mm;height:98mm;margin:0 auto;border:3mm solid #FFD60A;border-radius:6mm;overflow:hidden;background:#fff}}.ph img{{width:100%;height:100%;object-fit:cover;display:block}}
.etq{{display:inline-block;background:#E63946;color:#fff;font-weight:900;text-transform:uppercase;font-size:9mm;padding:4mm 9mm;border-radius:20mm;letter-spacing:.4mm}}
.ref{{font-size:3.4mm;color:#6b6b6b;margin-top:2mm}}</style></head><body>{tag}
<div class=band style="top:0;background:#E63946"></div><div class=stripe style="top:14mm"></div>
<div class=c style="top:24mm"><img class=logo src="data:image/png;base64,{LOGO}"></div>
<div class=c style="top:78mm"><span class=etq>Campe&oacute;n elegido por ustedes</span></div>
<div class=c style="top:102mm"><h1 style="font-size:21mm;padding:0 12mm">{nombre}</h1></div>
<div class=c style="top:150mm"><div class=ph><img src="data:image/jpeg;base64,{img_b64}"></div><div class=ref>Imagen de referencia</div></div>
<div class=c style="top:270mm"><p style="font-size:6.5mm;font-weight:800;color:#1D5BA3;margin:0">Gracias por votar en la Copa Sabana</p></div>
<div class=band style="bottom:0;background:#1D5BA3"></div><div class=stripe style="bottom:14mm"></div>
</body></html>"""
async def render(html,out):
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(); await pg.set_content(html); await pg.wait_for_timeout(300)
        await pg.pdf(path=out,width="210mm",height="297mm",print_background=True); await pg.screenshot(path=out.replace(".pdf",".png"),full_page=False); await b.close()
if __name__=="__main__":
    NOM={"chuleta":"Chuleta valluna","brosty":"Pollo brosty","pastor":"Cerdo al pastor","crispy":"Cerdo crispy BBQ","albondigas":"Albóndigas","pernil":"Pernil de pollo criollo","naranja":"Pollo a la naranja","espaguetis":"Espaguetis"}
    what=sys.argv[1]
    if what=="qr": asyncio.run(render(sign_qr(),"Aviso_QR_Copa_Sabana.pdf"))
    else:
        pid=sys.argv[2]; ej=(len(sys.argv)>3 and sys.argv[3]=="ejemplo")
        img=base64.b64encode(open(f"../img/{pid}.jpg","rb").read()).decode()
        asyncio.run(render(sign_campeon(NOM[pid],img,ej),"Aviso_Campeon_EJEMPLO.pdf" if ej else f"Aviso_Campeon_{pid}.pdf"))
