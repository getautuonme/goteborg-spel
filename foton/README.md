# Referensbilder och skanningar

Lägg originalen i en undermapp med husets OSM-nummer. För starthuset är det `foton/1412627475/`. Även `foton/batsman-bleks-gata-2/` fungerar. Undvik bilder av människor, registreringsnummer och hem där du saknar tillstånd.

Använd jpg, png eller webp. Namnge gärna bilderna efter väderstreck. Kör `npm run data`. Lokala filnamn registreras i `.cache/hus-privat.json`. Bilderna är referenser för modellering och ändrar inte fasaden automatiskt. Grundregistret `hus.json` innehåller inga privata filer.

En beskuren, upprätt Gaussian-splatmodell i SPZ eller PLY får ligga bredvid bilderna. Förbered den med Y uppåt och längsta husväggen längs X. Kör `LOKAL_SKANNING=1 python3 scripts/hus.py` och sedan `npm run dev` på din egen dator. Ta inte med grannhus eller mark långt utanför huset. Modellen centreras och skalas mot den längsta väggen. Bekräfta orienteringen visuellt. Den ursprungliga husgrunden styr fortfarande kollisionerna.

Git ignorerar originalen. Använd en ren utcheckning vid publicering. Sprid aldrig en lokal byggmapp med privat innehåll.
