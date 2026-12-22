"""Separate local assets, usable without installing a server. No private scan exports."""
import base64,re,json,shutil
from pathlib import Path
src=Path('dist'); dest=Path('results/Backatorp')
if (src/'world/scans').exists():raise ValueError('Privata skanningar får inte följa med i paketet')
dest.mkdir(exist_ok=True,parents=True)
page=(src/'index.html').read_text()
page=re.sub('<script type="module".*?</script>','',page)
css=next((src/'assets').glob('*.css'))
shutil.copyfile(css,dest/'spel.css')
page=re.sub('<link rel="stylesheet".*?>','<link rel="stylesheet" href="spel.css">',page)
scripts=['<script src="start.js"></script>']
(dest/'start.js').write_text('''window.files={};
window.openResource=function(name,mime,data){
 const raw=atob(data),bytes=new Uint8Array(raw.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
 files[name]=URL.createObjectURL(new Blob([bytes],{type:mime}));
};''')
for directory in ('world','bleks','assets'):
 (dest/directory).mkdir(exist_ok=True)
 for f in sorted((src/directory).iterdir()):
  if f.suffix=='.txt':shutil.copyfile(f,dest/directory/f.name);continue
  if directory=='assets' and (f.suffix!='.js' or not f.name.startswith('index-')):continue
  mime={'.webp':'image/webp','.png':'image/png','.json':'application/json','.js':'text/javascript','.wasm':'application/wasm'}.get(f.suffix,'application/octet-stream')
  key=f.relative_to(src).as_posix()
  if directory=='assets':key='assets/game'
  path=key+'.js'
  (dest/path).write_text('openResource('+json.dumps(key)+','+json.dumps(mime)+',"'+base64.b64encode(f.read_bytes()).decode()+'");')
  scripts.append('<script src="'+path+'"></script>')
scripts.append('''<script type="module">import(window.files['assets/game']).catch(e=>{document.getElementById('status').textContent='Kunde inte läsa spelfilerna. Packa upp hela mappen innan du öppnar spelet. '+e;console.error(e)})</script>''')
(dest/'index.html').write_text(page.replace('</body>','\n'.join(scripts)+'</body>'))
