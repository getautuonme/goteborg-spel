from pathlib import Path
import base64,html,json
from statistics import mean
base=Path('results')
def img(p):
 return '<img loading="lazy" src="data:image/jpeg;base64,'+base64.b64encode(Path(p).read_bytes()).decode()+'">'
def pair(a,b,desc):
 return '<div class="pair"><figure>'+img(a)+'<figcaption>Före</figcaption></figure><figure>'+img(b)+'<figcaption>'+desc+'</figcaption></figure></div>'
marks=json.load(open('qa/varv1.json'))
titles=['Båtsman Bleks gata 2','Infarten','Båtsman Bleks gata västerut','Södra slingan','Östra slingan','Båtsman Grås gata','Förskolan','Radhusen','Backatorpsskolan','Båtsman Kapers gata','Båtsman Rems gata, väster','Båtsman Rems gata, öster','Båtsman Lustigs gata','Båtsman Dubbels gata','Båtsman Långs gata','Plockerotegatan','Skogsstigen','Skälltorpsvägen','Busshållplatsen','Norra Plockerotegatan']
page='''<!doctype html><html lang="sv"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Backatorp · första blindtestet</title><style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1320px;padding:4vw;background:#f8f7f2;color:#182f2a;font:17px/1.55 system-ui}header{font-size:13px;letter-spacing:.13em;font-weight:700;color:#3a6d59;text-transform:uppercase}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.05}h1{font-size:clamp(46px,7vw,88px);margin:.3em 0}h2{font-size:clamp(28px,4vw,46px);margin:1.3em 0 .45em}p{max-width:800px}img{display:block;width:100%;height:auto;cursor:zoom-in}figure{margin:0}figcaption,small{font-size:14px;color:#4e655d}section,.pair{display:grid;grid-template-columns:1fr 1fr;gap:25px}h3{margin:8px 0;font-size:18px}article{margin-top:18px;border-top:1px solid #b5c3b7;padding-top:10px}b{float:right;color:#973e24}ul{padding-left:22px;font-size:15px}dialog{padding:0;border:0;background:#172521;max-width:98vw}dialog::backdrop{background:#091411ed}dialog img{max-height:95vh;object-fit:contain;cursor:zoom-out}button{position:absolute;right:6px;top:6px;border:none;padding:9px 16px;border-radius:4px;background:#fff;color:#142218} @media(max-width:800px){section,.pair{grid-template-columns:1fr}}</style>
<header>Göteborg / Backatorp &nbsp; • &nbsp; 21 december 2026</header><h1>Från gatan</h1>
<p>En oberoende granskare fick 40 anonyma bilder i slumpmässig ordning. Hälften var spelvyer och hälften var fria foton från svenska bostadsområden på Wikimedia Commons. Granskningen gjordes i 848 × 477. Klicka på en bild här för att se spelmotorns original i 1920 × 1080.</p>
<h2>0 av 20 bedömdes som foton</h2><p>Snittet blev 2,6 av 10. Vanliga problem var upprepade växter, otydliga vägkanter och livlösa fönster. Granskaren bedömde hur verklig bilden såg ut. Husens faktiska utseende har ännu inte kontrollerats mot platsfoton.</p>
<h2>Starten i samma vinkel</h2>'''
page+=pair('qa/00-Fore.jpg',base/'bleks/01-Efter.jpg','Efter bytet av hus, bil, figur och material')
page+='<h2>Omtag vid radhusen</h2><p>En list på garageporten skymde kameran. Efter att porten sänktes in i fasaden syns gatan. Ingen ny poäng har satts.</p>'+pair(base/'varv1/08-Radhusen.jpg',base/'varv2/08-Radhusen.jpg','Samma kamera efter korrigering')
page+='<h2>De 20 bedömda vyerna</h2><small>Första omgången · 1,63 meters kamerahöjd · Lokalt Chromium</small><section>'
for (k,v),title in zip(marks.items(),titles):
 page+='<article><h3><b>'+str(v['betyg'])+'/10</b>'+k[:2]+' · '+title+'</h3>'+img(base/'varv1'/k)+'<ul>'+''.join('<li>'+html.escape(a)+'</li>' for a in v['skäl'])+'</ul></article>'
page+='''</section><p>© OpenStreetMap contributors · AWS Terrain Tiles · Material och himmel från Poly Haven · Egna Blender-modeller</p><dialog><button>Stäng</button><img alt="Vald spelbild"></dialog><script>const d=document.querySelector('dialog');document.querySelectorAll('article img,figure img').forEach(i=>i.onclick=()=>{d.querySelector('img').src=i.src;d.showModal()});d.onclick=()=>d.close()</script></html>'''
(base/'Backatorp-blindtest-1.html').write_text(page)
