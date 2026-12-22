"""Read the two independent review records. Keep the original scores with each frame."""
from pathlib import Path
import json,base64,html,statistics
root=Path("results")
def enc(f):
 return '<img loading="lazy" alt="Spelbild" src="data:image/jpeg;base64,'+base64.b64encode(Path(f).read_bytes()).decode()+'">'
one,three=[json.load(open('qa/varv'+i+'.json')) for i in ['1','3']]
assert one.keys()==three.keys() and len(three)==20
base=(root/'Backatorp-blindtest-1.html').read_text()
footer=base[base.index('</section>'):]
page=base[:base.index('<header>')].replace('första blindtestet','två blindtest')
titles=['Starthuset','Infarten','Västra slingan','Södra slingan','Östra slingan','Båtsman Grås gata','Förskolan','Radhusen','Backatorpsskolan','Båtsman Kapers gata','Båtsman Rems gata, väster','Båtsman Rems gata, öster','Båtsman Lustigs gata','Båtsman Dubbels gata','Båtsman Långs gata','Plockerotegatan','Skogsstigen','Skälltorpsvägen','Busshållplatsen','Norra Plockerotegatan']
def score(q):return f"{statistics.mean(o['betyg'] for o in q.values()):.2f}".replace('.',',')
def photos(q):return sum(o['typ']=='foto' for o in q.values())
page+='<header>Backatorp · Bildkontroll · 21 december 2026</header><h1>Två blindtest</h1>'
page+=f'<p>I första testet bedömdes {photos(one)} av 20 spelbilder som fotografier. Snittet blev {score(one)} av 10. I andra testet var det {photos(three)} av 20 med ett snitt på {score(three)}. Två olika granskare bedömde omgångarna och kan ha använt skalan olika.</p>'
page+='<p>Varje test blandade de 20 spelbilderna med 20 fria fotografier från svenska bostadsområden på Wikimedia Commons. Alla visades anonymt i 848 × 477. Klicka på en bild för att granska originalet i 1920 × 1080. Samma kameravinkel används i båda omgångarna.</p>'
page+='<h2>Startvyn</h2><div class="pair"><figure>'+enc('qa/00-Fore.jpg')+'<figcaption>Före nattbygget</figcaption></figure><figure>'+enc(root/'hem3/01-Efter.jpg')+'<figcaption>Efter nytt ljus, material och modeller</figcaption></figure></div>'
page+='<h2>Alla 20 platser</h2><section>'
for i,k in enumerate(three):
 for label,folder,marks in [('Första testet','varv1',one),('Andra testet','varv3',three)]:
  record=marks[k]
  page+='<article><small>'+label+' · '+record['typ']+'</small><h3><b>'+str(record['betyg'])+'/10</b>'+k[:2]+' · '+titles[i]+'</h3>'+enc(root/folder/k)+'<ul>'+''.join('<li>'+html.escape(a)+'</li>' for a in record['skäl'])+'</ul></article>'
(root/'Backatorp-tva-blindtest.html').write_text(page+footer)
