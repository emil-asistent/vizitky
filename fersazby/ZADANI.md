# FérSazby (fersazby.cz)

Nový web pro Denisu Holazovou (finanční poradkyně; stávající web holazova.cz, repo ~/coolify-migrace/vizitky/denisa-holazova).
Projekt založen 20. 11. 2026 (Vojta). Předloha funkcí a textů: nejsazby.cz (Ergonomy Group, ProcessWire).

## Zadání od klientky (mail 19. 11. 2026 Vojtovi, doslovně podstatné)
- Doména www.fersazby.cz, mail info@fersazby.cz; koupí i fersazba.cz. Hlavní fersazby.cz. (20. 11. obě domény VOLNÉ.)
- Nahoře jako první kolonky: Úvěr na cokoliv „Chci nový úvěr s fér sazbou“; Konsolidace „Chci ušetřit na splátkách díky fér konsolidaci“; Spočítat hypotéku „Chci fér sazbu na hypotéku“; Pojištění vozidla „Chci fér pojistné pro své auto“.
- „fér sazby“ jako hezký brand nahoře, za tím spokojená rodinka nebo příjemné pozadí.
- Rychlý vstupní formulář hned nahoře: zadat kolik dluží / kolik potřebuje a aktuální splátku (viz nejsazby.cz), žádné dlouhé čtení.
- Posuvník splatnosti ponechat, výchozí 240 měsíců, plus políčko pro ruční zápis v měsících.
- Nabídky úroků zatím zachovat jak jsou (= tabulky bank na nejsazby.cz/*/nabidky/).
- Ověření SMS po zadání údajů (ať neklikají jen tak). Poptávky na info@fersazby.cz.
- Hlavně mobil (95 % lidí z telefonu).
- Ostatní texty zatím cca jako nejsazby.cz, upraví se společně.

## Jak funguje nejsazby.cz (stav 20. 11.)
- Kalkulačky: úvěr (výše, 12–120 měs.), konsolidace (výše 250 000–1 500 000, 12–240 měs.), hypotéka (cena nemovitosti, výše, 1–30 let, fixace 1–20 let, splátka).
- „Chci vidět nabídky“ → /…/nabidky/: „Naše sazba“ (úvěr/konsolidace 4,00 %, hypotéka 3,99 %) + seznam bank se sazbou a splátkou (KB 4,70, RB 4,80, ČS 4,97, mBank 4,99, Moneta 4,87/6,33, ČSOB 6,21/8,01, UniCredit 6,49, ESSOX 7, Cofidis 8,70; hypo RB 4,79 … ČSOB 5,99).
- Pak formulář: jméno, příjmení, e-mail, telefon, čistý příjem, zdroj příjmů, otázky exekuce/registr/prodlení, bydlení (hypotéka navíc typ nemovitosti a účel).
- Screeny mobil v podklady/nejsazby-screeny.
- Pojištění vozidla na nejsazby.cz NENÍ, je nové.

## Feedback Vojty
Zatím nic.

## Stav 20. 11. 2026 (postaveno)
- Kód: ~/coolify-migrace/vizitky/fersazby (repo emil-asistent/vizitky). Stránky se generují `node src/build.mjs` z src/data.mjs (sazby, texty kategorií) → public/.
- Náhled: https://fersazby.gomatela.cz (Coolify vh8jqkhd5qochfooifqjvkin, port 8257, tunel home-server-vizitky, noindex).
- Design: barvy a písma money2u (holazova.cz), vlastní kompozice. Fotky AI přes `obrazek` (zdroje foto-src/, mimo git).
- Poptávka: formulář → SMS kód (4 číslice, 15 min, 5 pokusů, 3× znovu) → mail. Náhled: SMS_PROVIDER=log (kód se ukáže na webu), maily s [NÁHLED] na PREVIEW_MAIL_TO.
- Zbývá: SMS brána (BulkGate, účet + kredit), domény fersazby.cz + fersazba.cz (Vojta přes Blueboard) → CF zóna, tunel, schránka info@fersazby.cz v mailcow (po přidání domény restart SOGo + flush memcached), MAIL_TO, přesměrování fersazba.cz. Potvrdit text patičky (vázaná zástupkyně money2u s.r.o., registr ČNB). Meta/Google měření až nakonec.

## 20. 11. 2026 odpoledne
- Tři návrhy loga (procento s fajfkou, monogram fs, bublina fér), zdroje src/logo/navrhy.py, stránka public/navrhy-loga.html.
- Pro klientku zvlášť na https://navrhy-loga-fersazby.vercel.app (bez odkazu na web). Vojta jí poslal mail, čeká se na výběr loga. Pak logo do webu + favicon.

## 22.–23. 11. 2026 noc (Vojta: „zamakej přes noc“, Denisa vybrala A1)
Rozhodnutí Denisy (mail 22. 11., podklady/denisa-2026-11-22/): logo A1, v hlavičce Kontakt → krátký formulář, pojištění vozidla ZATÍM NE, recenze jen z jejího souboru (26 ks).
Hotovo na náhledu fersazby.gomatela.cz (commity 1d3514c, 0369a43):
- Logo A1 všude: `src/logo/web_a1.py` → `logo-a1.json` → jeden `<symbol>` na stránku, barvy přes CSS proměnné (--l-t/r/f/s/c). Favicony, apple-touch, manifest a og.jpg ze znaku / s A1.
- Hlavička: Úvěr, Konsolidace, Hypotéka, Recenze + tlačítko Kontakt (vedle Kontaktu i telefon, na tabletu jen ikona). Na mobilu Kontakt + menu.
- /kontakt: jméno, e-mail, telefon, téma (4 dlaždice, ?tema= předvybere), nepovinná zpráva, Odeslat. Bez SMS (Denisa chtěla jedno tlačítko). `/api/kontakt`: honeypot + min. 2,5 s + 5/h z IP; na náhledu jde na PREVIEW_MAIL_TO (vojta@gomatela.cz). MAIL_DRY=1 = jen log (testy).
- Pojištění: kategorie `active: false` v data.mjs (návrat = smazat), /pojisteni-auta a /navrhy-loga → 301 na /.
- Recenze `src/recenze.mjs` (doslova, jen bez uvozovek, oprava „nenabidla“), na úvodu všech 26 s filtrem, na podstránkách jen jejich kategorie (úvěr 10, konsolidace 11, hypotéka 5).
- Podstránky (všechny tři, nejvíc dotažený Úvěr): citace z recenze v úvodu, tyrkysový pruh s čísly, srovnání bank s pruhy „kolik navíc“ (mobil 5 bank + tlačítko), recenze, formulář, otočné karty „na co“ (zadní strana = příklad splátky + předvyplní kalkulačku), Sami v bance × S FérSazby, kroky jako money2u průběh, FAQ, pruh „Napsat přes Kontakt“. Texty sekcí v `src/obsah.mjs`.
- Lighthouse Úvěr (lokál, mobil): výkon 96, přístupnost 100, best practices 100.
Vojta 23. 11.: recenze Petra V. a Jan P. (zmiňují pojištění auta) zatím nechat, ZEPTAT SE DENISY, až jí půjde nástřel. Telefon všude, kde dává smysl (hlavička, mobilní menu, Kontakt, pruh na konci stránek, patička). Kontakt bez SMS ok. Oprava překlepu nenabídla ok.

## 23. 11. 2026 večer: kritický průchod na počítači a plán (Vojta: „slabé, trochu AI, chci awwwards“)
Prošlo se všech 7 stránek na 1440 px (44 obrazovek). Hlavní slabiny:
- Všechny podstránky mají stejnou šablonu hera (tmavá fotka s přechodem, nadpis vlevo, bílá karta s kalkulačkou vpravo) a pod tím řadu sekcí se stejným rytmem: čárka, malý nadpis, velký nadpis, mřížka karet. Tohle dělá ten „AI“ dojem.
- Úvod: logo dvakrát nad sebou (hlavička a hero), malý nadpis, kalkulačka jako bílá lišta ze SaaS.
- Karty kategorií na úvodu mají nesourodé výšky a čísla (od 4,00 % vedle obřího od 3,99 %).
- Pruh s čísly (4,00 % / 9 / 15+ / 850+) se opakuje s O mně, čísla bez kontextu.
- „Na co to bude“: 4 stejné karty s ikonou a velkým číslem 01–04, prázdné místo uprostřed karty.
- Kroky: 5 stejných bílých krabic.
- Recenze: karty dobré, sekce bez vizuálního kotvení.
- Formulář poptávky dlouhý sloupec bez rytmu, vlevo prázdno.
Plán po sekcích: 1) hero úvodu: zkoušel jsem světlou i modrou verzi s kalkulačkou ve větě a fotkou s maskou, Vojta obě odmítl (rozmazané přechody, hrana fotky, „slabé“). Vráceno na PŮVODNÍ hero, to se mu líbí nejvíc. Hero úvodu dál neměnit bez jeho pokynu, 2) hero podstránek ve stejném jazyce, 3) srovnání bank, 4) kategorie na úvodu, 5) recenze, 6) kroky + O mně, 7) formulář poptávky, 8) FAQ a patička.
Patička: dole „© rok FérSazby.cz“ a „Web od Gomatela“ (drobně jako BASES).
Domény fersazby.cz a fersazba.cz Vojta koupil 23. 11. na Blueboardu (mail na info@gomatela.cz).

## 23. 11. 2026 pozdě večer: hero úvodu v2 (Vojta: „pracovat na původní verzi, kalkulačka se mi líbí, ale je tam spousta mezer“)
Původní verze je uložená: git značka `hero-puvodni-2026-11-23` a zmrazená kopie na náhledu `/puvodni` (soubory `public/puvodni.html` + `public/puvodni-soubory/`). Návrat: `git checkout hero-puvodni-2026-11-23 -- src/build.mjs public/app.js public/styles.css` a build.
Co bylo na původní slabé (měřeno na 1440×780, 1366×650, 1280×720, 1920×1080): logo dvakrát nad sebou, nadpis menší než logo, text přes obličej maminky a dcery, tlačítko kalkulačky na běžném notebooku pod okrajem obrazovky, tři čísla (3,99 % / 4,00 % / 10) dublovala kalkulačku, výsledek splátky v malé šedé krabičce, při přepnutí záložky karta skákala výškou.
Nová stavba (`heroV2` v build.mjs, styly `.hv-*` na konci styles.css):
- Jedno velké logo přímo v hlavičce (po odscrollování se zmenší do lišty), na mobilu zůstává značka přes fotku jako dřív.
- Výška, kde začíná kalkulačka (`--Y`), se počítá z výšky okna, takže celá kalkulačka i s tlačítkem je vidět na první obrazovce. Od `--Y` se odvozuje velikost fotky i nadpisu a šířka textu (`--tw`), aby text nikdy nelezl do obličejů.
- Fotka rodiny v plném rozlišení (1672 px), vlevo plynule přechází do modré jako v původní verzi, obličeje čisté. Žádné masky, žádné rozmazání.
- Úvodní věta je podepsaná Denisou (portrét v kolečku).
- Kalkulačka jako kartotéka: tři záložky se sazbou („od 4,00 %“), aktivní srůstá s kartou. Pole mají stejnou stavbu (částka i splatnost s − a +, posuvník, krajní hodnoty). Splatnost výchozí 240 měsíců, jde přepsat ručně (Denisa).
- Tmavý výsledek: velká splátka s přetáčením číslic, sazba, „o X Kč měsíčně méně než u nejdražší banky“ (u konsolidace „Ušetříte až“), tlačítko s Denisiným textem.
- Karta má ve všech třech záložkách stejnou výšku.
Ověřeno: Chrome 1280–2560 px, tablet 1024, mobil 390 a 360, jádro Safari (WebKit), všechny stránky bez chyb, odeslání kalkulačky přenese čísla na podstránku.
Zdroj fotky má jen 1672 px (AI, GPT), na retině je lehce měkká; zvětšení přes SeedVR2 by bylo placené (haléře), neděláno.

## 24. 11. 2026: fotka přes celou první obrazovku (Vojta: „hero v2 se mi líbí mnohem víc, jen fotku roztáhnout, ať je nahoře full page“)
- Vojta 24. 11. schválil hero v2 jako směr („na to bych klidně přešel“), výslovně chválil kalkulačku nahoře a Denisin citát s portrétem. Jediná připomínka: fotka má na počítači vyplnit celou první obrazovku.
- Hotovo jen na úvodu, počítače od 1200 px. Hero je vysoké jako okno, fotka ho vyplní odshora dolů, kalkulačka leží dole přímo na fotce. Tablet (861–1199 px) a mobil beze změny.
- Fotka má nahoře dopočítaných 180 px stěny a stropu (`public/assets/hero-rodina-vys-1672.webp`, 1672×1121; rodina a zbytek jsou původní pixely). Díky tomu může být rodina stejně velká jako dřív a nadpis zůstal velký. Generátor obrázků (`obrazek`) v tu chvíli neodpovídal, pás je spočítaný z horních řádků fotky.
- Výpočet rozložení je v `styles.css`, blok „ÚVOD — fotka přes celou první obrazovku“. Kalkulačka má tři výšky podle okna (294 / 262 / 238 px), z výšky kalkulačky se počítá nejmenší výška fotky, při které zůstane brada holčičky nad záložkami. Na vysokých monitorech kalkulačka vyjede výš za obličeji.
- Zkontrolováno skriptem na 28 velikostech od 1200×700 po 3440×1340 (obličeje nad kalkulačkou, text mimo obrys rodiny, tlačítko vidět) a v jádru Safari. Pod 650 px výšky okna je tlačítko kalkulačky pod okrajem, stejně jako dřív.
- Návrat k předchozí podobě: git tag `hero-v2-2026-11-24`.

## 24. 11. 2026 večer: první náhled odeslán Denise
- Vojta poslal Denise mail s odkazem na náhled. Je to první verze, chceme upřímný dojem jen k počítačové verzi (mobil zatím neřešený). Ptá se i na recenze Petry V. a Jana P. (pojištění auta). Zpětnou vazbu může poslat i hlasovkou.
- Hlasovku Vojta přepošle na emil.asistent@gomatela.cz. Přepis jen lokálně (Whisper na Studiu), nikdy do cloudu.
- Téhož dne ještě nasazeno: kompaktní patička s tenkým podpisem Gomatela, průhledná hlavička s velkým logem na podstránkách, jemné rolování kolečkem myši (Lenis).

## 27. 11. 2026: první zpětná vazba Denisy (podklady/denisa-2026-11-27/Poznamky.pdf) → jedna stránka za tým
Záloha před úpravami: git tag `pred-denisou-2026-11-27` + zmrazená kopie na náhledu `/zaloha-2026-11-27` (podstránky pod `/zaloha-2026-11-27-soubory/…`, fotka s rodinou tam zůstala).
Hotovo a nasazeno (commit de1aff9):
- Web je za tým, Denisa z něj zmizela (fotky, jméno, podpisy, „já“ → „my“ ve všech textech, JSON-LD bez osoby). Jmenovitě zůstala jen na /ochrana-osobnich-udaju (správce údajů + nový odstavec Informace o zprostředkovateli, sem se přesunul právní text z patičky). V GDPR textu nově: poptávku vyřizuje poradce z týmu (Denisa chce leady předávat i jiným).
- Jedna stránka: menu Úvěr/Konsolidace/Hypotéka/Recenze/Kontakt sjíždí na sekce (#uver, #konsolidace, #hypoteka, #recenze, #kontakt), zvýrazní sekci, ve které člověk je. Pořadí: hero s kalkulačkou → srovnání bank (živě podle záložky) → poptávka (výběr služby propojený se záložkami, SMS ověření beze změny) → tři služby (fotka, sazba, otočné karty) → Sami na pobočce, nebo s námi → recenze → kroky → tým po celé ČR (mapa krajů, znak loga ve 13 městech, src/mapa-cr.json) → FAQ → kontakt (krátký formulář) → patička.
- Podstránky /uver-na-cokoliv, /konsolidace, /hypoteka zůstaly pro reklamy a Google, v menu nejsou; jejich odkazy vedou na úvod s kotvou. /kontakt žije dál (stejný formulář).
- Čísla: úvěr i konsolidace od 3,97 %, 1000+ spokojených klientů, 1 mld.+ Kč (SITE.clients/volume v data.mjs). Pryč „15+ let praxe“.
- Texty přesně podle Denisy: karty konsolidace (drahé karty, úvěry u více bank, nebankovní), stavba, konec fixace, tlačítko „Mám zájem o fér sazbu“, formulář (Nezávazně a zdarma / Bez zbytečných poplatků / Údaje chráníme podle zákona GDPR), hotovo „Poptávka je ověřená a máme ji u sebe. Ozveme se vám co nejdříve.“, FAQ zamítnutý úvěr (nahoře), Sami na pobočce, nebo s námi?, pruh bez telefonu, patička (věta + tři služby + tlačítko Kontakt).
- Hero: obývák bez rodiny (GPT úprava původní fotky, foto-src/hero-pokoj.webp, public/assets/hero-pokoj-*.webp), místo portrétu znak FérSazby a „Tým FérSazby“. Návrat k rodině: v heroV2 vrátit hero-rodina-vys-1672.webp a hero-m-900.webp.
- Ověřeno Playwrightem: 22 kontrol (menu, záložky, srovnání, karty, poptávka se SMS → mail s kategorií, kontakt, podstránky), počítač 1280–1920, mobil se nerozbil.
Otevřené: telefon v hlavičce zůstal (Denisa ho smazala jen z pruhu a patička ho nemá), recenze a další FAQ Denisa ještě pošle, odpověď na Petru V. a Jana P. (pojištění auta) nedala.

### 27. 11. večer: loga bank
Denisa poslala obrázek log (KB, ČSOB, RB, ČS, mBank, Oberbank, ČSOB HB, UniCredit) + Trinity, Zonky, Cofidis, RSTS, Buřinka. Pás `bankLogos()` hned pod kalkulačkou, soubory v `public/assets/banky/` (oficiální weby bank a Wikimedia). Statistika v sekci tým teď „13 bank a spořitelen“. Pozor: srovnání sazeb dál ukazuje i MONETA a ESSOX, které v jejím seznamu nejsou.

### 28. 11.: úpravy z WhatsAppu (Denisa 27. 11. večer)
Zpráva + 14 screenů v `podklady/denisa-2026-11-27-whatsapp/`. Hotovo: sazby úvěru a konsolidace jen bankami z jejího seznamu (MONETA, ESSOX pryč, přibyly Trinity a Zonky), hypotéka podle fixace 3/5/7/10 let (naše 5,19/5,39/5,49/5,59 
### 28. 11.: úpravy z WhatsAppu (Denisa 27. 11. večer)
Zpráva + 14 screenů v `podklady/denisa-2026-11-27-whatsapp/`. Hotovo: sazby úvěru a konsolidace jen bankami z jejího seznamu (MONETA, ESSOX pryč, přibyly Trinity a Zonky), hypotéka podle fixace 3/5/7/10 let (naše 5,19/5,39/5,49/5,59 %, výchozí 3 roky), FAQ přesně v jejím pořadí, hero se třemi výhodami (Bez poplatků, Nezávazně, Rychlá odezva) místo citátu, na mobilu logo v hlavičce místo velkého v hero, menší mezera mezi srovnáním a formulářem. Nejasné bez textu: zakroužkovaná splatnost „155 měs.“ a screeny hypotečních karet.

## 1. 12. 2026: úpravy z WhatsAppu (Denisa, přeposlal Vojta přes iMessage, podklady/denisa-2026-12-01)
- Nadpis log: „Spolupracujeme s prověřenými bankami, stavebními spořitelnami a poskytovateli úvěrů“, přibyla Modrá pyramida (logo z kb.cz/cs/modra-pyramida, web pyramidy už běží pod KB). Statistika v týmu je teď 14 bank.
- Kdo za tím stojí: čtvrté číslo „15+ let praxe“, čísla ve dvou sloupcích (2×2).
- Karty hypotéky (zadní strana): Koupě + „A pokud máte jinou zástavu, umíme hypotéku i na 100 %.“, Stavba a Rekonstrukce přesně podle jejích textů. Tyhle tři poznámky posílala už 27. 11., k nám ale došly jen screeny bez textu, proto chyběly.
- Návrhy hera s fotkou domečku v dlani (její předlohy jsou z fotobank, proto vlastní fotky z GPT podle nich): /navrh-hero-4 (muž v obleku, tmavě modré pozadí), /navrh-hero-5 (předání domu u stolu, ztlumené do modré). Kód `homeFoto()` v build.mjs + public/hero-foto.css, zdroje foto-src/hero-ruka-dum.webp a hero-predani-dum.webp. Fotky mají 1672 px, webp 30–57 kB.

### 1. 12. večer: kontrola všech Denisiných požadavků proti živému webu (Vojta)
Zdroje: maily 19., 20., 22. a 27. 11. (Gmail, přeposlané Vojtou), Poznámky.pdf 27. 11. (13 stran), WhatsApp přes iMessage 27. 11. (text + 14 screenů), 29. 11., 30. 11. a 1. 12. Na živém webu Playwrightem na 1440 px i 390 px ověřeno 34 textů (tlačítka, patička, karty konsolidace a hypotéky přední i zadní strana, FAQ v jejím pořadí, banky, čísla), žádná zmínka o Denise mimo GDPR, žádné MONETA, ESSOX ani pojištění, sazby spotřebitelských úvěrů a hypoték po fixacích přesně podle ní, splatnost 240 a ruční zápis, podržení +/−, mapa, loga (14), formuláře. Telefon jen v mobilním menu a ve strukturovaných datech.
Nejistota: u screenů z 27. 11. se při přeposlání ztratily její texty (20:49 zakroužkovaných 155 měs., 21:15 červený rámeček kolem výhod v mobilním heru, 21:21, 21:54, 21:58, 22:03, 22:07). Všechny zakroužkované věci jsou opravené podle toho, co je z obrázku vidět, ale přesné zadání bez jejích textů ověřit nejde. Vojta má poslat screeny WhatsAppu 27.–30. 11. stejně jako 1. 12.

### 1. 12. pozdě večer: celý WhatsApp s Denisou (34 screenů, podklady/denisa-whatsapp-cela)
Z kompletní konverzace vyplynuly 4 věci, které chyběly (texty se dřív ztratily při přeposílání fotek), všechny hotové a nasazené:
- „Přehodit loga pod nabídky“: blok log je pod srovnáním bank (za poznámkou o orientačních sazbách), ne pod herem.
- Loga bank přímo ve srovnání sazeb (`OFFER_LOGOS` v build.mjs, `window.FS_LOGOS`), u hypoték ČSOB Hypoteční banka místo ČSOB (data.mjs). RSS a Buřinka bez sazeb, jen v logách.
- Menu podle ní: Úvěr, Konsolidace, Hypotéka, Jak to funguje, Kdo za tím stojí, Časté dotazy, Kontakt; v mobilním menu bez telefonu, jen e-mail. 861–1090 px jen služby (jinak se lišta nevejde).
- Na úvodu jen jedna služba podle volby v menu nebo v kalkulačce (`.svc-sw`, app.js `showSvc`), bez čísel 01–03, pak Proč přes FérSazby, Jak to funguje, Recenze, Kdo za tím stojí, Časté dotazy, Kontakt.
Mimo web: ptá se, jestli Vojta mluvil s kolegou na Google Ads (19:38). Vojta jí 15:03 slíbil SEO a GEO.

### 1. 12. noc: GDPR a právní kontrola webu (Vojta)
Web nepoužívá cookies, měření ani cizí skripty (písma vlastní), formuláře jdou jen přes náš server do mailu, SMS přes BulkGate, IP jen v paměti na hodinu. Stránka ochrany údajů doplněná podle čl. 13 GDPR (sídlo, právní základ b) a f), povinnost/následky, příjemci vč. Gomatela, BulkGate, Cloudflare a předání mimo EU, cookies, námitka, žádné profilování, ÚOOÚ), v patičce odkaz „Vázaný zástupce money2u s.r.o.“ (§ 76 a § 93 zákona 257/2016), zaškrtávátko poptávky už není „souhlas“, ale žádost o kontakt.
Chybí a závisí na Denise: reprezentativní příklad s RPSN u úvěru, konsolidace a hypotéky (§ 91 zákona 257/2016, web ukazuje sazby a splátky), registrační číslo v registru ČNB (§ 93), zpracovatelská smlouva Denisa–Gomatela (čl. 28 GDPR). Před Google Ads měřením nutná cookie lišta se souhlasem (§ 89 odst. 3 zákona 127/2005).

## 2. 12. 2026: Denisa (WhatsApp přes Vojtu, podklady/denisa-2026-12-02)
- „Přehoďte ty banky zpátky, jak to bylo“: pás log bank zase hned pod kalkulačkou, před srovnáním.
- Vybrala pozadí hera 5 (předání domečku s perem): úvodní stránka teď staví z `homeFoto('predani')`, indexovaná, s canonical.
- Na jejím počítači (Windows) se v poli částky uřízla nula („500 00“): `fitMoney` v app.js zmenší písmo, když se číslo nevejde.
- SMS ověření chce určitě, e-mail ne. Fakturace: BulkGate účet na její firmu, předplacený kredit.

## 3. 12. 2026 (Denisa přes Vojtu, podklady/denisa-2026-12-03)
Nasazeno na ostrou (commit f5f5967): mobilní menu zpátky na bílém pozadí (rozložení beze změny), v mobilním menu a v patičce přibyly Recenze klientů, v patičce odkaz Obchodní podmínky (PDF) = /obchodni-podminky.pdf (její Verze 1), zprostředkovatel na /ochrana-osobnich-udaju přepsán z money2u na SAB servis s.r.o., IČO 24704008, Jungmannova 748/30, Praha 1.
Vyřešeno: IP adresa nejdéle 1 hodinu podle PDF, server sladěn 3. 12. (ověřeno v server.js 14. 12.). Přeposílání info@ → fersazby@gmail.com čeká na Vojtovo ano. BulkGate čeká na schválení. Klíčová slova = export Ads z nejsazby.cz, na první kampaň.

Otevřené 4. 12.: Vojta se zeptá Denisy, jestli mají do mobilního menu přibýt Jak to funguje, Kdo za tím stojí a Časté dotazy.

## 13. 12. 2026: WhatsApp Denisa 9.–10. 12. (4 screeny přes iMessage, podklady/denisa-2026-12-13, IMG_5784–5787)
NASAZENO NA OSTROU 13. 12. večer (commit 8f2ef80, Vojta):
- Nejnižší částka úvěru i konsolidace 100 000 Kč (fotka 4, čt 10. 12. 13:35), úvod i podstránky.
- Klik na Konsolidace/Úvěr/Hypotéka v menu, patičce i z jiné stránky = stránka sjede úplně nahoru a přepne záložku, nadpis zůstane vidět (fotky 1–2, st 9. 12. 14:07–14:09, výklad Vojty). Funkce `toTop` v app.js.
- Odstavec `.fine-params` nad reprezentativním příkladem ve srovnání: splatnosti 12–120 / 12–300 (stavební spoření) / 12–360 (hypotéka) a RPSN 4,04–22,2 % (fotky 2–3, st 20:06 a 20:09). Důvod: Google Ads u osobních půjček chce na stránce min./max. splatnost a max. RPSN viditelně a odděleně od příkladu; hypotéky do té zásady nespadají.
- Výsledkové okno v heru (Vojta 13. 12.): úspora / rozdíl proti nejdražší bance jako vlastní řádek pod čarou (popis vlevo, částka s „/měs.“ vpravo), mezera nad tlačítkem, bez osamoceného „o“. Pod 380 px částka pod popiskem.
Otevřené: splatnost kalkulačky úvěru 240 vs. spotřebitelský úvěr max. 120, přeposílání info@ → fersazby@gmail.com + faktury Google na info@ (fotka 1, st 14:01). Karty konsolidace (karty, kontokorent) zvednuty na 100 000 Kč, „tečka“ = osamocené „o“ v řádku rozdílu, už pryč (Vojta 13. 12.).

## 14. 12. 2026: WhatsApp Denisa (podklady/denisa-2026-12-14, IMG_5788–5792 + iMessage 17:25)
- Menu nahoře OK (foto 2, 9:51). Splatnost kalkulačky nechat 240 u úvěru i konsolidace (foto 2, 9:51; foto 5, 9:57).
- Přeposílání info@ → Gmail ANO, „jak u mého pracovního mailu“ (foto 3, 9:54); „gmaily“ = jen fersazby@gmail.com, nebo i její osobní? čeká na Vojtu.
- Text splatností: ptá se, zda rozlišovat typy úvěru (foto 1, 9:50); návrh obecné věty 12–360 měsíců čeká na Vojtu.
- Google výsledky na mobilu jen „Úvěr na cokoliv“, chce i hypotéku (foto 3–4, 9:56): sitelinky volí Google, nejde vynutit.
- SAB kontakt na reklamy: Filip Kosík, filip.kosik.ext@sabservis.cz, +420 776 236 365 (14. 12. nebyl na příjmu, od 15. 12.).
- Faktury Google Ads a cookie lišta: bez odpovědi.
- HOTOVO 14. 12. večer (dc35474, Vojta): obecná věta „Doba splatnosti je od 12 do 360 měsíců podle typu úvěru“; info@ → fersazby@gmail.com teď včetně nevyžádané pošty (sieve id 13). Filipovi Kosíkovi volat až při ověření finančních služeb v Ads.

## 19. 12. 2026: WhatsApp Denisa (podklady/denisa-2026-12-19, IMG_5813–5816, mailem od Vojty)
- Google Ads: účet 552-826-2890 je ověřený (mail od Googlu na foto 1, číslo sedí s naším účtem, ocid 8718144692). Ptá se, zda bude vše hotové do konce roku a od Nového roku se spustí. Web ještě jednou celý zkontroluje.
- „3,97 %úroková sazba“, „od1 813 Kč“ ve výsledku Googlu (foto 2): není to Ads, ale běžné hledání, Google si text bere z bloku `.offer-ours` (build.mjs `offers()`), kde mezi prvky chybí v HTML mezera. Na stránce to není vidět. Oprava: mezery + `data-nosnippet` na blok, aby Google bral popis stránky.
- „fer sazby“ Google opravuje na „fed sazby“ (foto 3), „fer-sazby“ web najde. Není to chyba webu, dá se jen podpořit (alternateName, „Fér sazby“ dvěma slovy v textu) nebo koupit v Ads.
- Řádkování nadpisů podstránek (foto 4): v CSS všude stejné (38/38 px, změřeno ve WebKitu na 390 i 430 px), užší dojem dělají písmena p, y, j sahající pod řádek.
- HOTOVO 19. 12. na ostré (022dccf, Vojta): mezery mezi čísly a popisky (build.mjs, app.js), `data-nosnippet` na `.offers-grid`, `.phero h1` line-height 1.1, alternateName „Fér sazby / Fer sazby“ a popis úvodu „Fér sazby od 3,97 %“. Viditelné texty beze změny. Odpověď Denise: návrh dán Vojtovi do chatu.
- 19. 12. Vojta odeslal zprávu Denise i mail do SAB. ČEKÁ SE: (1) Denisa, zda smí do části Kdo za tím stojí přibýt věta „Fér sazby hledáme u bank i dalších poskytovatelů za vás.“ a zda po projití webu nemá další připomínky, (2) SAB, ověření finančních služeb pro Google Ads. Kampaň zatím nezačatá, plán jen textová reklama ve vyhledávání, spuštění nejdřív první pracovní týden v lednu. Od 1. 2. 2027 varování v reklamě na úvěry (zákon 217/2026 Sb.).

## 20. 12. 2026: WhatsApp Denisa (podklady/denisa-2026-12-20, IMG_5821–5823, mailem od Vojty)
- Na zprávu z 19. 12. „Je to v pořádku.“ K větě „Fér sazby hledáme u bank i dalších poskytovatelů za vás.“ se ptá, kde by byla a zda je kvůli hledání „fer sazby“ na Googlu. Výslovné ano zatím NEDALA, na web nepřidávat.
- Návrh umístění: Kdo za tím stojí, pod nadpisem „Působíme po celé České republice“, MÍSTO první věty „Portál FérSazby srovnává nabídky bank a dalších poskytovatelů za vás.“ (říká skoro totéž).
- Ptá se, zda už jsou v Google Ads klíčová slova (nejsou, kampaň nezačatá, její exporty jsou v podklady/denisa-2026-12-03) a nabízí přístup do Ads účtu nejsazby. Návrh: ano, přístup jen pro čtení pro fersazby@gmail.com, ne heslo; ověřit, že účet patří jí.
- Odpověď Denise: návrh dán Vojtovi do chatu, odeslání nepotvrzeno. SAB se v Gmailu neozval.
- 20. 12. večer (Vojta): větu dát méně nápadně. Návrh: místo Kdo za tím stojí do Častých dotazů jako otázka „Kde najdu fér sazby na úvěr?“ (pole FAQ v build.mjs, rozbalovací). NE skrytý text ani text schovaný v patičce (pravidla Googlu o spamu, rozbalovací otázky jsou výslovně v pořádku). Google sám píše, že kvůli AI není nutný zvláštní formát, studie o otázkách a AI jsou jen od dodavatelů nástrojů a rozcházejí se, proto Denise slibovat jen „může pomoct“. Čeká na její ano. Kampaň v Ads nezaložená, čeká se na SAB; přístup do Ads nejsazby Vojta chce využít.
- 20. 12. večer: Vojta odpověď Denise ODESLAL. ČEKÁ SE: (1) Denisa, ano k otázce „Kde najdu fér sazby na úvěr?“ v Častých dotazech (odpověď = věta „Fér sazby hledáme u bank i dalších poskytovatelů za vás.“), bez jejího ano nepřidávat, (2) Denisa, nasdílení Ads účtu nejsazby na fersazby@gmail.com jen pro čtení, (3) SAB / pan Kosík, ověření finančních služeb. Kampaň nezaložená.
- 20. 12. pozdě: Denisa „Dejte to tam do těch častých dotazů. Zkusíme to.“ → NASAZENO (ae4e6f6): poslední častý dotaz „Kde najdu fér sazby na úvěr?“ / „Fér sazby hledáme u bank i dalších poskytovatelů za vás. Stačí vyplnit krátkou poptávku a ozveme se vám.“ (i FAQPage a llms.txt), IndexNow.
- Ads nejsazby: nasdílet nemůže (sdílené jí někdo jiný), nabízí screeny nebo TeamViewer. Z PDF 3. 12. už máme klíčová slova za celé období (zobrazení, prokliky, cena), vylučující slova a rozšíření. Chybí: vyhledávací dotazy, konverze/cena za konverzi za celé období, texty reklam a nastavení kampaní (rozpočet, rozvrh PO-PA / SO-NE, cílení). Návrh: stáhnout přehledy jako minule (PDF), ne TeamViewer.
- 21. 12.: Vojta poslal Denise postup na 2 přehledy z Ads nejsazby (PDF, Celkové období): Kampaně → Statistiky a přehledy → Vyhledávací dotazy, a Kampaně → Kampaně. ČEKÁ SE na ně + na SAB. Z PDF 3. 12. (celé období): 130 klíčových slov (105 aktivních), 29 351 prokliků, ø 38 Kč, útrata 1,13 mil. Kč, 3 445 konverzí à 328 Kč (co byla konverze, nevíme), PMax 0 konverzí. Před spuštěním napojit generate_lead do Ads (zatím žádná skutečná poptávka).
