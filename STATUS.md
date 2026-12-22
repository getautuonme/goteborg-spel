# Steg E · 22 december 2026 · Test utan publicering

Uppladdning till det offentliga repot och fullständiga tester är godkända.
Publiceringen är pausad i väntan på ett separat beslut. Kör inte Backatorp
för att enbart testa. Testflödet test-e.yml saknar rättigheter att publicera.
Inga klientinställningar eller kartbitar från Google ingår i testbygget.
Resultat för den aktuella versionen finns i GitHub Actions under Steg E.
Lokalt har källkontrollen, E1–E9 och tre Python-prov av källtexter passerat.
Samtliga tidigare testfiler har jämförts med nattversionen utan ändringar.

## Testomgång 1 · GitHub Actions 50988185410

Källkontroll mot GitHub-hemligheten, 28 av 28 Node-prov, fyra Python-prov,
kartgranskning, 455 av 455 körningar i vardera läget, typkontroll, bygge och
offlineexport godkända. Båda loggorna hämtade. Ubuntu 26.04 stöddes inte av
Playwright 1.56.1. Webbläsarproven återstår i nästa körning på Ubuntu 24.04.
Höjdmodellen gav noll användbara värden och AWS-reserven aktiverades.
Inläsningen kompletteras med Göteborgs TFW-filer och separat placeringsprov.

## Pausat

- Direktöverföring av home.glb (17 083 444 byte) stoppades två gånger av
  verktygets gräns på 16 MiB per anrop. Löst via tre delar i körning
  50987935006. SHA-256 och Git-ID matchade originalet. Engångsjobbet
  är borttaget och bara den kompletta originalfilen ingår i spelet.

- Fullständig installation på den lokala datorn hindras av nätverksåtkomst
  och saknade beroenden. Kör hela sviten på en standardmiljö i Actions.
- Den riktiga 3D-sessionen, besökarnas källrad och bilder på Pages kräver
  ett separat publiceringsbeslut. Ingen sådan session ingår i testkörningen.

---

## Historik före uppladdning

# Steg E · 22 december 2026 · Väntar på godkännande

Inget uppladdat till GitHub. Ingen publicering, aktiv spellänk eller verifierad Google-bild.
GitHub bekräftar att getautuonme/goteborg-spel är offentligt, storlek 0.
Ingen STATUS.md hittades där. Arbetskopian utgår från goteborg-spel-natt-0058.zip
i Hämtade filer. Den separata bilageöverföringen slutfördes inte. Filens SHA-256
står i qa/steg-e/lokalt.log. Originalet har lämnats orört.

## Lokalt kontrollerat

- Regler 22–28 gäller före äldre motstridiga besked. Alla ursprungliga testfiler är
  byteidentiska. Samma vägkoordinater, styrning och köralgoritm. Bilen står
  2,28 m från spelarens start. Kartans origo ligger inne i huset och används
  för projektionen. Första E och körrutten med 747 kontrollpunkter fungerade.
- 15 nya Node-prov och fyra Python-kontroller gröna. Den riktiga renderaren
  från NASA-AMMOS 0.5.5 har körts med Three r180 och syntetiska svar i minnet.
  Provat session, källtexter, tom scen, avbrott, kvot, reserv och skydd mot
  localhost. Inga riktiga ion-anrop och inga sparade kartbitar. Nyckelsökning
  efter incheckade värden och kända format godkänd lokalt. Exakt sökning
  mot GitHub-hemligheten återstår i Actions.
- Den kontrollerade SWEN17_RH2000-filen ger 35,705 m geoidhöjd vid origo.
  Oberoende koordinatprov vid start och fyra hörn godkänt. Läsning av 0,5 m
  GeoTIFF och AWS-reserv provade med syntetiskt raster.
- 11 av 13 tidigare automatiska Node-tester körda och godkända i avgränsad
  testmiljö. Se qa/steg-e/lokalt.log. För körtesterna användes Rapier 0.19.0
  och bearbetade kartfiler från ett äldre lokalt prov, Backatorp-prov-2329.zip.
  Alla 1 184 grunder, 808 vägobjekt och 937 lyktstolpar kontrollerades mot
  0058. Portar lästes ur 0058. Individuella träd identifierades med OSM-noderna.
  Körlinjer räknades om i ett separat JS-verktyg när Shapely saknades.
  Bearbetade äldre filer ingår inte i spelets nya källor.
- Båda körproven klarade 454 av 454 väg-ID:n och 455 av 455 separata
  körningar på cirka 25,2 km. Se qa/steg-e/road-runs.json och photo-roads.json.
  Andra provet använder de osynliga hindren för 3D-läget. Ingen av körningarna
  mäter Google-modellen eller bevisar visuell överensstämmelse.

## Pausat

- De vanliga installationerna av npm- och Python-paket gick inte att genomföra
  efter nät- och cacheförsök. DNS nekades, kompletta lokala paket saknades.
  Det gäller bland annat pyproj, Shapely och SciPy. Typkontroll, Vite,
  full datagenerering och två gamla tester som kräver 16 nybyggda
  vägkantstexturer återstår. Källsyntax, arbetsflödets YAML och arkivet
  har kontrollerats separat.
- Lokalt serveruttag nekades och ett separat Chrome-prov kunde inte starta.
  Inga nya bilkamerabilder, flygbilder eller GPU-värden. Bilder i results/
  är äldre referenser från originalet. Bekräfta verkliga loggor, källrad,
  ljus, skuggor, 3D-täckning och bilens höjdläge på länken. En giltig
  terrängyta utan detaljerade hus kan inte säkert särskiljas automatiskt.
- Stadens verkliga 2022-raster och båda loggorna är inte verifierade lokalt.
  Actions hämtar dem. Vid luckor används AWS, som kan avvika i höjd. Utan
  giltig geoid eller loggor aktiveras endast reservgrafiken.
- Användarens stopp gäller både uppladdning till offentligt repo och Pages.
  Hela Steg E är öppet tills alla tester och publicerad länk är kontrollerade.

## Efter godkännande

1. Kontrollera repot igen före uppladdning. Behåll nyckeln i GitHub Actions.
   Sajten är offentlig och den begränsade klientnyckeln kan läsas av besökare.
2. Kör Backatorp från main via workflow_dispatch. Enbart push publicerar
   ingenting. Arbetsflödet kör låsta tester, båda vägproven, reservvyer
   och storlekskontroll. Inga krav på FPS eller laddtid utan verifierad GPU.
3. Ett liveprov via https://getautuonme.github.io/goteborg-spel/ använder hela
   projektadressen som Referer. En nyckel låst till sökvägen kan avvisa
   domänroten i den ursprungliga testbeskrivningen. Inga försök med vidgade
   rättigheter. Provet räknas som en inläsning. Kontrollera fyra vyer från
   start och Båtsman Bleks gata, inklusive båda loggor och alla källor.
4. Redovisa eventuell kvarstående avvikelse. Ingen godkänd publicering ännu.

---

## Historik före Steg E

# Backatorp först
Läs RULES.md. Endast Backatorp A–E. Övriga etapper pausade. Inget godkänt på publicerad länk än.

## A – under arbete
Fyra OSM API 0.6-rutor sparade seriellt, med versionsnummer utan redigerarnamn, efter inventering av Overpass-cache som saknade noder och norra kanten. AWS Terrarium från cache. Ingen ny hämtning behövs. Origo i hus 1412627475. Garage 202351511 och infart 1412619865. Sadeltak enligt senaste instruktionen har företräde framför OSM.
## Pausat
- GitHub-repot saknas vid två kontroller. Användaren skapar det. Inget annat repo berörs.
- Äldre Overpass-försök på större området stoppade efter serverfel. Ersatta av fyra OSM-filer. Ingen Sverigefil.
- Etapp 2–6 enligt användaren.
- Alla 1 184 byggnader och 808 highway-objekt matchade utdraget. Fyra gångpassager genom hus kräver öppna bottenvåningar. 40+40 koordinatstickprov utan avvikelse mot projicerad OSM. 937 lyktstolpar. Skog från stängda ytor. Ofullständiga relationer vid kanten kan lämna luckor. Ingen fotoreferens.
## B – under arbete
- Lokalt gröna tester för första E, mjuk gräns och platser. Bot nådde 747/747 punkter, ca 2 525 m med 60 Hz fysik. Följer vägnätet med backning, vänder vid skolans tillfart på Kapers, åter till infarten inom 2,4 m. Ej trafikregeltest.
- Första lokala filen Backatorp-provspel.html öppnad via file:// i Chromium. E fungerade. Kameran fastnade först bakom garaget, kameraklippning mot väggar tillagd. Laddning 3,34 s, cirka 1 FPS i mjukvarurendering, ej godkänt.
## C–E – under arbete
- Handmodell vid nummer 2, nio stilpaletter, egna modeller, skuggor, procedurljud, svenska kontroller, paus och karta. Första 10-vygranskning lokalt: spegelvänd skylt, dis ovanifrån, gles skog vid västra gränsen, skolan behöver tydligare karaktär. Förbättra.
- Tre förbättringsvarv efter första bildgranskning. Korrigerade dubbelexponerad skyltbaksida, dis, skog vid västra gränsen, kantsten, häckar, skolentré och skylthöjd. Två öppna skogsrelationer klippta mot områdets kant med hjälp av inre OSM-ringar. Skog utan entydig geometri kan fortfarande saknas. Inga påhittade vägar eller hus.
- Sex automatiska tester gröna i slutbygget. Högsta uppmätta glapp vid prov längs husväggar 7,03 cm. Avser väggar med prov var 25:e cm och markkontakt för stammar i modellen. Övriga detaljer är inte geometriskt verifierade. Inga stammar på vägytan, fyra passager genom hus öppna, vägarnas mittlinjer fria. Vägbredd klipps visuellt vid hus. 31940 träd och buskar inklusive procedurvegetation. Vissa enskilda OSM-träd uteslutna vid överlapp. 20 angivna husnummer på Bleks gata i byggnadstaggar, inte extrapolerade.
- Chromium lokalt via en fristående HTML, 1152 × 680, SwiftShader utan hårdvaruacceleration. Mellan 5,63 s till start, 1,10 FPS. Låg 2,71 s, 2,22 FPS. Körprovet omfattar insteg, W, C, Esc, M och meny. Mätning från webbläsarens animationstakt under det korta testet. Inga röda fel. Varning i Rapier-initiering. 10 lokala vyer manuellt granskade, ej live.
- Kvar under 8/10 i flera bilder, särskilt natur på privata tomter, repetitiva fasader och fönster, lekplatser, ljussättning. Hus och vegetation är stiliserade. Inga påståenden om fotolikhet. Busskyltar använder närmaste plattform, parkeringar och tillbehör förenklade, trappor och infart visuellt tolkade. Kontrollera särskilt dörranimation, höjdvariationer, husnummer, märkning och detaljer i fält. Ingen separat bergmodell utan kartstöd. Fysik i horisontalplanet plus markföljning, fjädring och hopp. Minikarta och större lokal karta utan ruttplanering. Ingen trafik eller flyg.
## Pausat efter lokala tester
- FPS-målet missat på två inställningar i programvarurendering. Profilera på vanlig dator med GPU. Kvalitetsval i Esc. Godkänn inget förrän 30 FPS och övriga kriterier har uppnåtts.
- GitHub Pages kan inte publiceras eller kontrolleras ännu. Repot saknades i anslutningen även vid sista kontroll. GitHub Actions i .github/workflows/pages.yml är förberett men inte kört. Avvakta användaren efter lokala E. Första öppna punkt är publicering för provspel och kontroll av A/B på verklig länk, därefter C–E enligt reglerna.
## Fortsätt
Kontrollera endast goteborg-spel. Läs eventuell ny STATUS.md på GitHub innan filer ändras. Den lokala källkoden finns i goteborg-spel.zip. All data ligger i data/. Se README.md för bygge. Efter ny publicering, granska alla tio bilder från GitHub Actions och uppdatera denna fil. Testet av prestandamål är en öppen kvalitetskontroll. Funktionstesterna får inte tolkas som slutgodkännande.

## Ny avgränsning – bara startvyn
- GitHub-sökning och direktuppslag gav inget åtkomligt goteborg-spel. Publicering pausad. Lokalt projekt återanvänt. Inga platsfoton eller skanning bifogade.
- Blender 4.3.2 med inbyggd bpy, GLB och Cycles används. Poly Haven-källor i art/assets.py. Bild före ändring i 1920 × 1080 tagen från den gamla kameran.

## Nattbygge, hela området – aktuell plan
Nya regler 14–17 gäller. I ordning A baslinje, B material/ljus, C startvy, D hus, E gator, F natur, G bil/figur, H prestanda, ljud, kollisioner och tester, I bildgranskning och förbättringsvarv. Arbetet upphör 22/12 kl. 07.00 Asia/Dubai. Schemalagda fortsättningar 00–06 samt morgonrapport 07. Skapa inga dubbletter.
- A. Lokal git-tagg backatorp-fore-natt-20261221. Sex tester, kartrevision, bygge och hela gamla webbläsarprovet inkl. tio vyer gröna. Se qa/baseline.log. Första vyn 4,43 s, SwiftShader 0,87 FPS, inga konsolfel.
- Pausat: GitHub svarade 404, inget fjärrrepo är konfigurerat. Publicera inte vid rött. Molnmaskinen har ingen /dev/dri och Macens GPU är inte ansluten. Använd lokalt Chromium med SwiftShader för bildkontroll och redovisa det separat.
- Beslut: behåll motor, fysik och kontroller oförändrade. Nya resurser är separata från koden. Ingen foton/-mapp vid start. Ingen ny hämtning av OSM.
- B. Källa och licenser i public/bleks/CREDITS.txt. 24 KTX2-kartor 2048 × 2048, HDRI, Cycles-karta och Blender 4.3.2-exporter på disk. Laddare och AgX införda, integration och bildtest följer.
- C. Startvyn läser Blender-modeller för hus, bil, förare och växter. Ny laddare, äkta terräng och gamla fysiken. Utkast 1 visade för brun panel. Justerat vitmålning och dagsljus. Fem kontrollvinklar i qa/home.json. Godkännande återstår.
- Pausat. Första bildförsöket stannade på tung vegetation. Cycles-renderade trädprofiler på avstånd avlastar nu, men ren programvarurendering är fortsatt långsam. Fritextsökning hos Commons gav inget användbart efter två försök, kategoriurval gav 46 bilder för att välja 20 referenser.
- D. 1 184 hus i hus.json varav 541 med OSM-adress. OSM-polygon och källa per uppgift. Blender-fönster, entréer och stuprör instansieras nära spelaren, fasader läser registret. KTX2-material på väggar, tak, staket och detaljer. Fem startbilder granskade lokalt, vit panel korrigerad. Resterande problem är framför allt platta fönsterreflexer, svaga kontaktskuggor, kantiga blad och för jämn gräsmatta.
- Nio lokala test godkända inklusive befintlig provrutt, extra kontroller för polygoner, modellformat och kameror. Fast kamera i qa/views.json. foton/README.md beskriver automatisk indexering, modellval görs manuellt från bilderna. Spark endast vid lokal import med LOKAL_SKANNING=1. Ingen verklig skanning tillgänglig för verifiering. Skanning av nummer 2 kräver finjustering då delar av garaget delar mesh med huset.
- E–G. Nya markmaterial på alla rutor, damm och skarvar i startvyn. Även gräs och växtprofiler. Blender-bil 4,6 m, animerad vuxen och dörr kopplade till samma spelkontroller. Export med scripts/offline.py skapar results/Backatorp med separata texturer, modeller och kod för provspel utan installation. Kontroll med file:// i Chromium lyckades. Funktion och grafik behöver fortsatt kontroll.
- H. Första provet på 454 körsträckor klarade 442. Försök två med fri körlinje (python tests/lanes.py och node tests/roads.mjs) klarade 452 på samma fysik. Pausat efter två försök. OSM 1042394984 har bara 2,3 m inom spelbar gräns, vid ett hus. OSM 351828516 på Båtsman Lustigs gata stannar i en kurva. Flytta inte hinder, kartan eller gränsen. Återkom efter bildgranskning. Publiceringsspärr ska hålla tillbaka Pages.
- I. Första bildserien 20 × 1920 × 1080 från riktiga spelmotorn finns i results/varv1. Förblindad bedömning pågår med 20 ytterligare referenser ur Wikimedia Commons, se qa/commons-sources.json. Originalen är endast bedömningsunderlag och delas inte vidare.
- I, varv 1. Granskare utan tidigare sammanhang klassade samtliga 20 som spel. Snitt 2,6 av 10. Samtliga skäl finns i qa/varv1.json. Femtonde bilden har kantiga träd, skolskylten har inget fäste och 08 hade en balk genom kameran. Kontroll med QA, samma vinkel 08 efter försänkt port, visar nu hela gatan. Behåll 1/10 tills en separat granskare bedömt den nya bilden.
- Varv 2. Detaljmodeller optimerade, färre trianglar i gardiner. Takpannerelief tillagd på nära hus, garageportar försänkta, ny glasreflex och skuggprojektion. Nio test gröna. Lokala omtag 08, 09, 14. Ingen uppladdning till Pages.
- H återupptagen. Boten backar och tar om trånga kurvor. Testet räknar nu både individuella väg-ID:n och delsträckor, beräknar körlinje inom vägbredden och håller bilens mitt utanför garageväggen. Samma Rapier och kollisionsytor. 454/454 väg-ID:n, 455/455 separata körningar, totalt 25 202 m testlinje. De två kortaste innanför gränsen är 0,5 m och 0,8 m. En körning per sträcka med separat start, inte en sammanhängande resa. qa/road-runs.json. Utgången för första nattversionen i qa/night.log, 11,60 sek till startsignal, 0,141 FPS i Chromium SwiftShader, inga röda konsolfel. Ej GPU och tidsvärdet avser signalen före slutlig skärmpresentation.
- Varv 3 pågår. Utifrån bildkritiken har gångens anslutning vid nummer 2 justerats till den verkliga öppningen i häcken. Häckarnas läge är oförändrat. Omgivande hus genereras från registret. Detaljer i trädkronorna görs med Cycles-renderade kvistar. Skolskylten får två fästen. Skarpare beläggningskanter och markeringar räknas ut i scripts/roadpaint.py från cachad OSM.
- Varv 3. Andra oberoende blindtestet, 20 nya bilder blandade med 20 foton. Ingen spelbild bedömd som foto. Snitt 1,90 av 10. Radhusvyn bedömdes 3 mot 1 tidigare. Notera att granskarna var olika. Roller, resultat och referenser finns i qa/varv3.json, qa/blind3.json och qa/commons-varv3.json. Tydlig regression med utstickande takpannor. Samtidig programvarurendering överskred 60 s vid W i webbläsarprovet. Ingen lansering.
- Varv 4. Takens relief klipps till varje faktiskt takfall. Rättningen kontrollerad i vyerna 03, 05, 07, 08, 09, 13 och 14. Ändra inte poängen på de gamla vyerna. Nya reflexer från egna spelmiljön återges på fönster och bil, och strålkastarna har nya projektorer. Förenklad visning vid mycket långa bildtider. Kameror, fysik, inmatning och tidigare tester är oförändrade.
- Varv 5. Vyn på Lustigs visade port på fel vägg. För 78 portar hittades en delad infarts- och husnod med plats för en port. Övriga lägen utgår från vägsidan och markeras som antagna. Verifiera särskilt 03, 08 och 13.
- Kontroll av varv 5. Genomgång av samtliga 20 vyer. Garageporten ligger nu mot infarten vid Lustigs och takfelen i vy 03 och 08 är borta. 12 test godkända. Karta och alla tio äldre webbläsarvyer provade. 13,42 s till startsignal, 0,186 FPS i SwiftShader. Inga röda konsolfel. Se qa/varv5.log. Ingen uppmätt GPU-prestanda.
- Varv 5 blindtest. 20 nya bilder, 20 fria kontrollfoton. 0 av 20 spelbilder klassade som foto. Snitt 2,50 jämfört med 1,90 för varv 3 med en annan granskare. Se qa/varv5.json. Sämst bland annat infart 02, skola 09, skogsstig 17 och Skälltorpsvägen 18, samtliga 2 av 10. Ingen vy godkänd.
- Varv 6. Skogsstigens kanter och vägmarkeringar beräknas på ett finare raster innan nedskalning. Separat kontaktmörker från kartans byggnader, stammar och häckar. Närmaste växterna prioriteras i varje ruta och trädkronornas bredd och färg varierar. Ingen kartposition flyttad. Kartrevision och 13 lokala tester gröna, inklusive nytt prov av alla 16 markbilder och kontakt vid hus. Ny bildserie och webbläsarprov pågår. I 02 behöver hjulens skuggor förbättras, i 05 finns fortfarande en ljus rand vid horisonten.
- Varv 6, kontroll. Alla 20 bilder i 1920 × 1080 lokalt granskade. Vägkanterna längs stigen ser jämnare ut, men mittlinjen på Skälltorpsvägen flyter ut och kantsten överlappar i 15. Webbläsaren klarade E, körning, C, paus, karta och samtliga tio äldre vyer utan röda fel. Se qa/varv6.log. Samma fysik och kontrollkod.
## Pausat
- Publiceringsprovet tests/release.mjs stoppar varv 6 vid 0,181 FPS i SwiftShader. Startsignal efter 11,84 s. Ingen Mac eller ansluten GPU att mäta på. Ingen publicering, ingen verifierad spellänk. GitHub saknar fortfarande konfigurerat fjärrrepo här.
## Nästa bildvarv
- Förbättra kontakt under bilen och glas i fönster samt puts på garage och fasader. Behåll kameror, bilens position och vägnät. Kontrollera omtag innan fler ändringar. Vägmarkeringar i 18 behöver sedan skarpare kontur.
- Varv 6 blindtest. 0 av 20 bedömdes som foto. 2,60 av 10 i snitt, ny granskare. Lägst 2/10 för 05, 07, 10, 13, 15 och 17–20. Detaljer i qa/varv6.json. Kontrollfoton från Commons används enbart för bedömningen. Återstående problem omfattar även horisontens ljusa kant och schablonartade trädkronor.
