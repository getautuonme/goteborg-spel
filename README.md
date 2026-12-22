# Backatorp

Fristående webbläsarspel för dator med TypeScript, Vite, Three.js och Rapier. Öppna STATUS.md före ändringar. Endast Backatorp ingår.

## Steg E

Det senaste beskedet finns överst i STATUS.md. Utveckling på localhost och
offlinepaket använder alltid reservgrafiken. Inga lokala nycklar behövs.
På godkänd Pages-adress hämtas 3D från ion först när höjdmodell och
obligatoriska loggor är kontrollerade. M förstorar kompassen i 3D-läget.

## Lokalt

Kräver Node 24, Python 3.12 samt beroenden i requirements.txt. Kartkällorna ligger i data. En komplett uppsättning används utan nya anrop. Om en av de fyra OSM-filerna saknas hämtas just den rutan under bygget.

```sh
npm ci
python3 -m pip install -r requirements.txt
npm run data
python3 scripts/audit.py
python3 scripts/geo.py
python3 -B tests/city.py
python3 -B tests/city-worldfile.py
python3 -B tests/credits.py
npm test
npm run build
python3 scripts/offline.py
npm run preview -- --host 127.0.0.1
```

I en andra terminal, kör `npx playwright install chromium` och `npm run smoke`. Webbläsartestet skriver bilder och mätningar i results. Alternativt öppna results/Backatorp/index.html lokalt. Tangenterna visas i Esc-menyn. Dra med vänster musknapp för att se dig om. M växlar kartstorlek. Webbläsarens lokala lagring håller plats, bil och inställningar.

## Publicering

Efter godkännande används endast det angivna repot med Pages inställt på
GitHub Actions. Arbetsflödet Backatorp körs manuellt på main. En push i sig
startar ingen publicering. Samtliga funktionsprov körs före deploy. På GPU
gäller de tidigare gränserna för FPS och laddtid. Utan verifierad GPU används
bara de funktionella kraven. Egna källdata finns i data/. Under Actions
hämtar scripts/geo.py --download Göteborgs GeoTIFF och scripts/credits.py
hämtar officiella loggor. Ingen kartbit hämtas när paketet byggs.

Först efter tester och offlineexport skriver Actions en separat JSON-fil
för webbläsaren i dist/ med den begränsade klientnyckeln från CESIUM_ION_TOKEN.
En statisk sida kan inte dölja en klientnyckel från besökare. Behåll därför
bara läsbehörighet för 2275207 och projektets publicerade sökväg. Under
liveprovet används den faktiska adressen som Referer, inklusive sökvägen.
Tidigare bildprov körs med reservgrafik. Ett separat prov på publicerad
sida använder en spelomgång för samtliga fyra E-vyer. En omkörning av
samma arbetsflöde får inte göra om den debiterbara kontrollen.

Källor för villkor och identifiering

- https://cesium.com/learn/ion/cesium-ion-access-tokens/
- https://cesium.com/learn/ion/content-usage-and-attribution-guide/
- https://cesium.com/legal/terms-for-google/
- https://developers.google.com/maps/documentation/tile/policies
- https://developers.google.com/maps/documentation/tile/create-renderer
- https://github.com/NASA-AMMOS/3DTilesRendererJS

## Källor och begränsningar

Se data/README.md. 3D-detaljer utöver OSM och användarens beskrivning är antaganden. Entréer, dörrar, fönster, fasader, trädslag, placering av dekorationer, antal parkerade bilar och storlek på växtlighet är tolkningar. Kartskiktet och den bearbetade kartdatabasen får återanvändas enligt ODbL. Originalutdrag och bearbetningskod finns tillsammans här.


## Kontrollrunda

Kör hela provet från projektets rot. Starta först Vites förhandsvisning på port 4173. För en separat installerad Chromium kan du ange sökvägen i LOCAL_CHROME.

```sh
python3 tests/lanes.py
node tests/roads.mjs
node tests/photo-roads.mjs
npm run smoke
node tests/check-views.mjs
node tests/views.mjs
VER=bleks SET=qa/home.json node tests/views.mjs
node tests/release-e.mjs
```

Körprovet startar bilen separat på varje sträcka. När en infart slutar vid en garageport och karossen skulle skära in i garaget börjar bilens mitt 2,11 meter från väggen. Vid områdesgränsen räknas bara den åtkomliga delen. Se qa/road-runs.json och de kortaste sträckorna i STATUS.md. Ingen kollisionsyta ändras i provet.

## Bygga om konsten

Färdiga resurser följer med i public/bleks. Den vanliga körningen kräver inte Blender. För lokal ny export används Blender 4.3 med Python och bpy, KTX-Software med toktx, samt ImageMagick. Bygg kartan först. art/assets.py läser Poly Haven-filer till den lokala cachen. art/encode.sh gör materialkartor. Följande kommandon uppdaterar modeller och ljus.

```sh
blender -b --python-exit-code 1 -P art/property.py
toktx --t2 --genmipmap --encode etc1s --qlevel 207 --clevel 1 --assign_oetf linear public/bleks/irradiance.ktx2 .cache/irradiance.png
blender -b --python-exit-code 1 -P art/moving.py
blender -b --python-exit-code 1 -P art/facades.py
blender -b --python-exit-code 1 -P art/branches.py
blender -b --python-exit-code 1 -P art/garden.py
```

Se foton/README.md för lokala bilder. Paketera aldrig ett bygge med privata skanningar. För granskning finns första blindtestets resultat i qa/varv1.json. Kör inte om samma bild under nytt namn för att ändra ett betyg.
