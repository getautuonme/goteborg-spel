# Regler för Göteborg
1. Endast detta fristående projekt får ändras. Läs STATUS.md först. Bevara godkända delar. Efter två misslyckade försök, dokumentera under Pausat, gå vidare och återvänd sist.
2. En funktion är klar först när dess regel, gröna automatiska test och verifiering på publicerad adress finns. Kör hela testsviten före varje publicering. Inga påhittade kartor. Stoppa bygget eller visa ett fel vid saknade data.
3. Etapp 1 har origo 57.7575361, 11.9691502. EPSG:3007, 1 m per enhet, öst = x, syd = z. 500 m per ruta, spelgräns 57.7525–57.7670 och 11.9560–11.9790. Överför bara bearbetad OSM och AWS Terrarium till spelet. Ingen karttjänst under spel. Visa båda källorna. Verifiera alla hus och vägar samt 40 slumpade grunder mot OSM, högst 1 m fel.
4. Använd hus 1412627475 och äkta polygon. Gulbrunt tegel, vitt trä, mörkt tegeltak, vit entré med trappsteg och räcke, runda buskar. Start på mark utanför hus högst 25 m från origo. Parkerad bil högst 10 m från spelaren. Tryck E ska räcka från start och fungera för avstigning.
5. WASD, mus, Shift, mellanslag, E, C, R, M och Esc. Svensk paus, minikarta, gatunamn, hastighet, lokal sparning och tre grafikkvaliteter. Rapier för kollisioner. Egna figurer, fordon och ljud. Inga tillgångar från GTA eller Google.
6. Inga konsolfel. Mät laddning (<10 s), FPS (mål 60, lägst 30 på vanlig laptop), granska publicerade bilder själv. Stoppa vid publiceringsfel. Etapp 2–6 pausade. Se STATUS.md.
7. A. Återanvänd data, fyra seriella OSM API 0.6-uttag i data/, inga dubbletter. Varje husgrund och väg ska finnas kvar. Inga hus eller träd på körbanan. Högst 10 cm luft mot mark. Mjuk inbromsning vid gräns med texten ”Vägen till stan öppnas senare”.
8. B. Bilen på infarten öster om huset, spelaren intill vänd mot bilen. Testbot med spelets kollisioner via Grås, Plockerotegatan, Backatorpsskolan och Skälltorpsvägen hem igen. Publicera för provspel.
9. C–D. Sadeltak enligt senaste beskrivningen. Minst åtta husstilar. Visa verkliga tomtdetaljer, skog, stigar, skolor och hållplatser. Kollisioner för hus, häckar, staket, träd och stolpar. Kontrollera figur, hjul, dörr, ljus och kamera.
10. E. Ljud och prestanda. Tio fasta vyer i tests/play.mjs. Betygsätt karta, hus, natur och ljus 1–10. Förbättra betyg under 8, max tre varv. Publicera igen. Stanna efter E.

11. Kvalitetslyft enbart vid Båtsman Bleks gata 2. Målet är att allt ska se ut som ett foto, med verkliga material, mått och ljus. Detta ersätter den tecknade stilen i startvyn. Kartpositioner, vägar, fysik, körning, kontroller, minikarta och tidigare tester är låsta.
12. Bygg närmodeller i Blender med bpy. Leverera GLB, Cycles-ljuskartor, 2K-skannade CC0-material som KTX2, HDRI och AgX. En tegelrad med fog är 75 mm. Bilen är cirka 4,6 m lång. Inga bilder från Google. Fotografier eller skanning från användaren går före tolkade detaljer.
13. Jämför fem fasta 1920 × 1080-vyer mot svensk tegelfasad i 3–5 varv. Dokumentera tre skillnader per vy, mät FPS och behåll före och efter. Först efter gröna tester och kontroll av GitHub Pages kan arbetet godkännas.

## Nattbygge 21–22 december 2026
14. Hela Backatorp inom ursprunglig avgränsning omfattas nu. Punkt 11:s geografiska begränsning, tecknad grafik och föregående stopp efter E ersätts. Varje bild ska kunna misstas för ett foto taget från gatan. Bildfel i användarens lista ger högst 4/10. Allt arbete i detta projekt. Varken konton, köp, Googles bilder eller ändringar av kartpositioner, styrning, tidigare tester eller fysik.
15. Spara varje punkt i git. Två försök eller 45 minuter per hinder innan Pausat. Timvis publicering endast om samtliga tester är gröna. Kontrollera publicerad version innan något godkänns. Första vyn under 20 sekunder. Minst 30 FPS, mål 60 på GPU med Chrome. Särredovisa programvarurendering.
16. hus.json omfattar varje OSM-hus med kända och antagna egenskaper. Behåll byggnadens polygon. Använd bara dokumenterad placering av vägar, behåll verkliga genomgångar. Kontrollera alla körbara vägar med boten. Import av foton och skanningar får inte ändra fysik.
17. Ta 20 fasta vyer i ögonhöjd 1920 × 1080. Låt en separat granskare utan tidigare sammanhang klassificera dem i slumpordning tillsammans med 20 fria svenska foton från Commons. Inget högre betyg utan ny bild. Förbättra det största felet i sämsta vyn och testa igen. Byt plats efter tre varv utan förbättring. Fortsätt till 07.00 UAE-tid även om allt når åtta. Redovisa begränsningar.
18. Körprovet ska redovisa både samtliga körbara OSM-ID:n och varje separat körsträcka innanför gränsen. Prova även korta sträckor vid gränsen. Flytta aldrig en fysisk spärr för att få godkänt. Redovisa om en väg måste testas i delar.
19. Stigar och körbanor har separata material. Vägkanten beräknas från bredd och kurvatur, vägmarkeringar från kartans lägen. Granska löv, barr, skyltfästen, glas, kontakt med mark och fria gångytor från de fasta kamerorna.
20. Takpannornas relief följer den verkliga takpolygonen med högst 36 mm utstick över takfallet. När garage och infart delar en nod på väggen ska porten följa infartens anslutning om öppningen får plats.
21. Kantutjämna vägar från befintlig geometri. Baka markens kontaktskuggor vid husgrunder, häckar och stammar separat från vägarnas material. Behåll stammarnas lägen även när kronorna varieras.

## Steg E · Backatorp · 22 december 2026

Följande punkter ersätter endast motstridiga delar av tidigare regler för E.
Nattens publiceringsschema är avslutat. Före uppladdning till det offentliga repot
och före Pages krävs användarens godkännande. Ingen kostnad eller kortregistrering.

22. Enda externa 3D-lagret är Google Photorealistic 3D Tiles via Cesium ion,
    tillgång 2275207 och NASA-AMMOS 3d-tiles-renderer i Three.js. Privat,
    icke-kommersiellt spel utan reklam eller köp. En session per spelomgång.
    Endast projektets Pages-adress. Inga nycklar i källor, git, chatten,
    loggar eller offlinepaket. Kontrollera det faktiska värdet i Actions.
    Se proven E1, E3–E6 och tests/check-views.mjs.
23. Använd endast strömning för den aktuella vyn. Ingen förhandsladdning,
    beständig lagring, service worker eller egen cache för kartbitar. Respektera
    Cache-Control. Frigör oanvända resurser. Ingen avläsning av geometri,
    höjder, mått, former eller bildinnehåll från Google för tester, ljus eller
    fysik. Endast laddningsstatus, synlighet och källuppgifter används av spelet.
    Se E2, E4, E10, E11 och E14.
24. Behåll origo 57.7575361, 11.9691502 och kartans EPSG:3007.
    SWEN17_RH2000 omvandlar ellipsoidhöjd till RH 2000. Använd Göteborgs
    Höjdmodell 2022 på 0,5 m för 3D-läget, med AWS Terrarium i reserv.
    Hindren följer de befintliga OSM-grunderna med fria passager, byggnadshöjd
    från registret, individuella OSM-träd och lyktstolpar. Låt vägar, körning,
    kontroller och tidigare automatiska prov vara oförändrade. Se E12, E13,
    E15, tests/city.py och tests/photo-roads.mjs.
25. När Google visas döljs hela den egna miljön, inklusive skanningar, mark,
    vägmarkeringar, extrabilar och båda kartstorlekarna. Behåll spelarens bil,
    figur, mjuka kontaktskuggor och gränssnitt. C växlar från cirka fem meter
    till låg kamera och förarvy. Visa FPS, kompass, gata och km/h.
    Låg, Mellan och Hög styr detaljnivå. Fototexturer ska vara obelysta,
    utan dimma, nya skuggor och tonmappning. Se E8, E15 och vyprovet.
26. Visa Google Maps, samtliga synliga källor i frekvensordning och Cesium ion
    längst ner utan överlapp. Prioritera att all text syns om raden blir för
    lång på en liten skärm. Vid saknad källinformation, nyckel, täckning,
    driftstörning eller förbrukad kvot visas ordinarie grafik och minikarta
    med kort förklaring. Se E3–E7, E10, E11, E14 och tests/credits.py.
27. Endast GitHub Actions till getautuonme/goteborg-spel på main.
    Högst 100 MB per fil och mindre än 1 GB publicerat innehåll.
    Testa utan nyckel före publicering. Verifiera därefter den publicerade
    versionen i en enda session. Räkna provet som en av månadens inläsningar.
    Programvarurendering ger inga giltiga prestandamätningar och får inte
    stoppa publicering på grund av FPS eller laddtid. Funktionstester krävs
    alltid. Se E1, E9, tests/release-e.mjs och tests/check-views.mjs.
28. Godkänt kräver dokumenterad regel, grönt automatiskt prov och kontroll av
    publicerad länk. Kontrollera fyra bilder från bilkamera och ovanifrån vid
    starten och på Båtsman Bleks gata. Efter två misslyckade försök per hinder,
    skriv under Pausat i STATUS.md och fortsätt med övrigt.
