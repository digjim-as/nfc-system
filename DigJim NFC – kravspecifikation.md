# DigJim NFC – kravspecifikation

Dec 22, 2026 · @Leif Ibsen

## Om dokumentet

Dig Jim AS ønsker udviklet en **demonstrator** af DigJim NFC: en fungerende løsning, der beviser den ønskede funktionalitet med rigtige NFC-brikker og telefoner, før der investeres i en endelig produktionsløsning.

Demonstratoren skal bygges på gratis platforme:

- **Supabase** (gratisplan) som database, login og serverlogik.
- **GitHub** til kildekode, automatisk bygning (GitHub Actions) og udgivelse af webdelene (GitHub Pages).

Dig Jims eget ERP-system kobles ikke på. I stedet skal der laves en **ERP-simulator**: en webapp, der efterligner de dele af et ERP, som DigJim NFC skal arbejde sammen med.

**Sådan læses kravene**

- **SKAL** = obligatorisk. Et tilbud, der ikke opfylder kravet, er ikke dækkende.
- **BØR** = ønsket. Leverandøren angiver, om og hvordan det opfyldes, og hvad det koster.
- **KAN** = mulig udvidelse. Prissættes som option.

Hvert krav har et id (fx NFC-03), så tilbud, test og ændringer kan henvise til det.

## Baggrund og formål

Dig Jim AS (Norge, digjim.com) sælger patenterede slidedele til gravemaskineskovle, bl.a. skuffetænder, som er lette og hurtige at skifte. Hver del skal have et **digitalt ID**: en NFC-brik, der knytter den fysiske del til dens historik.

Løsningen skal:

1. **Bevise ægthed.** Kunder og forhandlere skal kunne se, at en del er original, og kopier skal kunne opdages.
2. **Håndtere garanti.** Slutkunden registrerer delen selv, og Dig Jim kan se, hvem der har hvilke dele, og hvornår garantien løber.
3. **Spore forløbet.** Fra produktion over lager, plukning og forsendelse til kunde og service.

Navnet over for brugere er **“DigJim Digital ID”**. Produkter omtales generisk som “enhed” eller “produkt”, så løsningen senere kan dække andre dele end tænder.

## Omfang og afgrænsning

Demonstratoren består af fem brugerflader og en fælles database. Den skal dække hele forløbet fra produktion til service, men med testdata og et begrænset antal brugere.

| Omfattet | Ikke omfattet |
| --- | --- |
| Mobilapp til produktion, lager, plukning og service (Android) | Selve NFC-brikkerne og deres montering i delene |
| Webløsning til kontor: sporing, søgning, historik | Integration til Dig Jims rigtige ERP-system |
| Kundeside til ægthedstjek og garantiregistrering | Webshop og betaling |
| Administration: brugere, roller, drift | Hardware: telefoner og læsere |
| ERP-simulator (webapp): kunder, produkter, ordrer, forsendelse, faktura | Drift med rigtige kunder og rigtige persondata |
| Datamodel, sikkerhed, backup og drift på gratisplaner | Betalte driftsplatforme og servicegaranti |

Demonstratoren skal være bygget, så den senere kan videreudvikles til drift: ERP-simulatoren skal kunne udskiftes med en integration til det rigtige ERP, og databasen og platformen skal kunne opgraderes uden at omskrive brugerfladerne.

## Aktører, roller og begreber

| Rolle | Hvem | Bruger | Kan |
| --- | --- | --- | --- |
| Produktion | Dig Jims medarbejdere | Mobilapp | Knytte brik til enhed, registrere produktion |
| Lager | Dig Jims medarbejdere | Mobilapp | Registrere på lager, plukke til ordre, pakke |
| Kontor | Dig Jims salg og administration | Web | Se sporing og historik, søge, håndtere ordrer og forsendelse |
| Service | Dig Jim eller forhandler | Mobilapp | Registrere service, udskiftning, reklamation |
| Slutkunde | Ejer af maskinen | Kundeside (mobilbrowser) | Tjekke ægthed, registrere garanti |
| Administrator | Dig Jim (få personer) | Admin | Oprette brugere og roller, se drift, eksportere |
| Systemansvarlig | Leverandør eller Dig Jims IT | Admin | Drift, backup, opdateringer |

**Begreber**

- **Enhed:** én fysisk del med én NFC-brik, fx én skuffetand.
- **Produkt:** varetypen, enheden er af (varenummer, navn, model).
- **Brik:** NFC-taggen. Den har et fabriksunikt UID og en skrevet URL.
- **Hændelse:** en registrering i enhedens liv (produceret, på lager, plukket, sendt, registreret af kunde, service).
- **Garantiregistrering:** slutkundens tilknytning til enheden med navn, kontakt og placering.

## Enhedens livscyklus

En enhed går gennem seks trin, og hvert trin registreres ved at scanne brikken. Slutkunden kan scanne og se ægtheden når som helst efter levering.

*Diagram: En enhed går gennem seks trin fra produktion til service (enhedens livscyklus · 6 trin)*

+ 1 Produceret · Brik knyttes til enhed · Produktion · mobilapp
+ 2 På lager · Registreret med placering · Lager · mobilapp
+ 3 Plukket til ordre · Kontrol mod ordrelinjer · Lager · mobilapp
+ 4 Sendt til kunde · Følgeseddel og faktura · Kontor · ERP
+ 5 Garanti registreret · Ægthed vist for kunden · Slutkunde · kundeside
+ 6 Service · Service eller udskiftning · Service · mobilapp
+ Hvert trin er en hændelse i enhedens permanente historik, som kontoret følger i sporingen.
+ 1 Produceret → 2 På lager
+ 2 På lager → 3 Plukket til ordre
+ 3 Plukket til ordre → 4 Sendt til kunde
+ 4 Sendt til kunde → 5 Garanti registreret
+ 5 Garanti registreret → 6 Service

En enhed kan også kasseres eller få en ny brik (NFC-08). Begge dele registreres som hændelser.

## NFC-brik og digitalt ID

Brikken er nøglen til alt andet: én brik identificerer én enhed, og den skal kunne læses af en almindelig telefon uden app.

| Id | Krav | Prioritet |
| --- | --- | --- |
| NFC-01 | Hver enhed har præcis én brik, og hver brik hører til præcis én enhed. | SKAL |
| NFC-02 | Brikken identificeres ved sit fabriksunikke UID. UID’et gemmes ved tilknytning. | SKAL |
| NFC-03 | Brikken indeholder en URL (NDEF) til kundesiden med enhedens id, så en telefon åbner siden uden app. | SKAL |
| NFC-04 | URL’en må ikke afsløre persondata og må ikke kunne gættes til andre enheder (fx tilfældigt id, ikke løbenummer). | SKAL |
| NFC-05 | Løsningen opdager kopier: en scanning, hvor URL og UID ikke passer sammen, markeres som mulig kopi. | SKAL |
| NFC-06 | Brikken låses efter skrivning, så indholdet ikke kan ændres. | BØR |
| NFC-07 | Støtte for brikker med kryptografisk ægthedsbevis (fx NTAG 424 DNA / SUN), så kopiering af UID ikke er nok. | BØR |
| NFC-08 | En brik kan kasseres (defekt, fejlmonteret) og en ny tilknyttes enheden, med begge hændelser i historikken. | SKAL |
| NFC-09 | Brikken skal tåle montering i slidedelen og brug på en gravemaskine. Valg af brikmodel aftales med Dig Jim. | SKAL |

Krav til selve brikkens fysiske holdbarhed og montering ligger hos Dig Jim. Leverandøren skal rådgive om brikmodel ud fra NFC-05 til NFC-07.

## Mobilapp

Appen er medarbejdernes værktøj: man scanner en brik og registrerer, hvad der sker med enheden. Den skal være hurtig at bruge med handsker og i et lager med dårlig dækning.

| Id | Krav | Prioritet |
| --- | --- | --- |
| APP-01 | Android-app, der læser NFC-brikker med telefonens indbyggede læser. | SKAL |
| APP-02 | iPhone-app med samme funktioner. | BØR |
| APP-03 | Login med e-mail og password. Kun brugere oprettet af en administrator kan logge ind (ingen selvregistrering). | SKAL |
| APP-04 | Funktioner styres af brugerens rolle: produktion, lager, service. | SKAL |
| APP-05 | **Produktion:** scan ny brik, vælg produkt (evt. produktionsordre), knyt brik til ny enhed. Brikkens URL skrives og låses i samme trin. | SKAL |
| APP-06 | **Lager:** registrer enhed på lager, med placering. | SKAL |
| APP-07 | **Plukning:** vælg en kundeordre, scan enheder til ordren. Appen afviser enheder af forkert produkt, enheder der allerede er plukket, og overskud ud over ordrelinjens antal. | SKAL |
| APP-08 | Når en ordre er færdigplukket, vises det tydeligt, og ordren er klar til forsendelse. | SKAL |
| APP-09 | **Service:** scan enhed og registrer service, udskiftning eller reklamation med fritekst. | SKAL |
| APP-10 | **Opslag:** scan en vilkårlig brik og se enhedens produkt, status og historik. | SKAL |
| APP-11 | Kontinuerlig scanning: flere brikker i træk uden at trykke mellem hver. | SKAL |
| APP-12 | Tydelig bekræftelse ved hver scanning (lyd, vibration, farve), og en forståelig fejltekst ved afvisning. | SKAL |
| APP-13 | Registreringer gemmes lokalt uden dækning og sendes, når der er forbindelse igen. | BØR |
| APP-14 | Indbygget hjælp: kort vejledning pr. skærm og forklaring på fejlbeskeder. | SKAL |
| APP-15 | Appen findes også som webversion til demo i en browser (Chrome på Android kan læse NFC). | KAN |
| APP-16 | Opdatering af appen kan ske uden at brugerdata eller login går tabt. | SKAL |

## Sporing og kontor (web)

Kontoret skal kunne finde enhver enhed og se dens fulde historik i en browser på PC.

| Id | Krav | Prioritet |
| --- | --- | --- |
| WEB-01 | Webløsning, der virker i aktuelle versioner af Chrome, Edge og Firefox på PC. | SKAL |
| WEB-02 | Samme login og roller som appen. | SKAL |
| WEB-03 | Oversigt over enheder med filter på produkt, status, kunde, ordre og periode. | SKAL |
| WEB-04 | Søgning på enheds-id, brik-UID, ordrenummer, kunde og serienummer. | SKAL |
| WEB-05 | Enhedens tidslinje: alle hændelser med dato, tid, bruger og sted. | SKAL |
| WEB-06 | Overblik over lager: produceret i alt, på lager, plukket, sendt, ledig pr. produkt. | SKAL |
| WEB-07 | Ordreoverblik: plukkestatus pr. ordre og ordrelinje. | SKAL |
| WEB-08 | Liste over mulige kopier og afviste scanninger (NFC-05) til opfølgning. | SKAL |
| WEB-09 | Liste over garantiregistreringer med udløbsdato. | SKAL |
| WEB-10 | Eksport af lister og en enheds historik til CSV/Excel. | SKAL |
| WEB-11 | Opdateres automatisk eller ved skift af fane, så data ikke er forældet. | BØR |
| WEB-12 | Indbygget hjælp og forklaring på fejlbeskeder, som i appen. | SKAL |
| WEB-13 | Kan åbnes i flere faner samtidig uden at login går i stykker. | SKAL |

## Kundeside og garanti

Kundesiden er det eneste, slutkunden ser: hun holder telefonen mod delen, og siden åbner med svar på, om delen er ægte, og mulighed for at registrere garanti.

| Id | Krav | Prioritet |
| --- | --- | --- |
| KUN-01 | Siden åbner direkte fra brikken i telefonens browser, uden app og uden login. | SKAL |
| KUN-02 | Viser tydeligt om delen er en ægte Dig Jim-del, med produktnavn og produktionsdato. | SKAL |
| KUN-03 | Ukendt eller mistænkelig brik giver en klar advarsel med kontaktoplysninger til Dig Jim. | SKAL |
| KUN-04 | Kunden kan registrere garanti: navn, e-mail, telefon, maskine og placering. | SKAL |
| KUN-05 | Samtykke til behandling af persondata indhentes ved registrering, med link til privatlivspolitik. | SKAL |
| KUN-06 | En enhed kan kun garantiregistreres én gang. En ny ejer kræver kontakt til Dig Jim eller en kontrolleret overdragelse. | SKAL |
| KUN-07 | Kunden får kvittering på skærmen og pr. e-mail med garantiperiode. | SKAL |
| KUN-08 | Beskyttelse mod misbrug: begrænsning af antal registreringer pr. tidsrum og robottjek. | SKAL |
| KUN-09 | Siden viser ingen persondata om tidligere registreringer til andre. | SKAL |
| KUN-10 | Siden kan vise produktinformation, monteringsvejledning og kontakt. | BØR |
| KUN-11 | Sproget følger telefonens sprog: norsk som standard, engelsk som reserve. | BØR |

## ERP-simulator

ERP-simulatoren er en selvstændig webapp, der spiller Dig Jims ERP. Den ejer kunder, produkter, ordrer og fakturaer, og DigJim NFC arbejder sammen med den gennem en klart defineret snitflade, som senere kan pege mod det rigtige ERP.

| Id | Krav | Prioritet |
| --- | --- | --- |
| ERP-01 | Egen webapp med eget link, men samme login og brugere som resten af løsningen. | SKAL |
| ERP-02 | Kunderegister: opret, ret og søg kunder (navn, adresse, kontakt). | SKAL |
| ERP-03 | Produktregister: varenummer, navn, model, garantiperiode. Produkterne bruges af app og sporing. | SKAL |
| ERP-04 | Produktionsordrer: produkt og antal. Produktion i appen knyttes til ordren, og simulatoren viser antal produceret. | SKAL |
| ERP-05 | Kundeordrer med ordrelinjer (produkt, antal). Ordrerne vises i appen til plukning. | SKAL |
| ERP-06 | Lageroverblik pr. produkt: produceret i alt, på lager, reserveret, plukket, sendt, ledig. | SKAL |
| ERP-07 | Når en ordre er færdigplukket, kan den sendes fra simulatoren. Det danner følgeseddel og pakkeliste med enhedernes id’er. | SKAL |
| ERP-08 | Fakturering af sendte ordrer med fakturaoversigt. | SKAL |
| ERP-09 | Indbakke med automatiske beskeder fra DigJim NFC: ordre færdigplukket, enheder produceret, afvigelser. | SKAL |
| ERP-10 | Indlæsning af produkter, produktionsordrer og kundeordrer fra CSV, med validering og fejlrapport. Eksempelfiler følger med. | SKAL |
| ERP-11 | Al udveksling mellem DigJim NFC og simulatoren går gennem en dokumenteret snitflade (fx API eller databasefunktioner), så simulatoren kan erstattes af det rigtige ERP. | SKAL |
| ERP-12 | Testdata kan nulstilles og genskabes med ét klik til nye demoer. | SKAL |
| ERP-13 | Simulatoren er tydeligt mærket som demo, så den ikke forveksles med et rigtigt system. | SKAL |

## Administration, brugere og drift

Administration er adskilt fra brugernes værktøjer, så de daglige brugerflader forbliver enkle.

| Id | Krav | Prioritet |
| --- | --- | --- |
| ADM-01 | Separat administrationsflade (web, evt. også app) kun for administratorer. | SKAL |
| ADM-02 | Opret, deaktiver og slet brugere, tildel roller og nulstil password. | SKAL |
| ADM-03 | Find en brik eller enhed og se alle data om den, også dekrypterede kundefelter for administrator. | SKAL |
| ADM-04 | Eksport af en kundes data (indsigtsret) og sletning (ret til at blive glemt) uden at ødelægge enhedens historik. | SKAL |
| ADM-05 | Overblik over drift: databasestørrelse, seneste aktivitet, fejl i integrationer, seneste backup. | SKAL |
| ADM-06 | Log over administrative handlinger: hvem gjorde hvad hvornår. | SKAL |
| ADM-07 | Indstillinger: garantiperiode pr. produkt, grænser for misbrug (KUN-08), kontaktoplysninger. | SKAL |
| ADM-08 | Nye versioner kan afprøves, før de udgives til demonstratoren (fx en separat testgren eller et testprojekt). | SKAL |
| ADM-09 | Indbygget selvtest, der kører hele forløbet igennem med testdata og viser resultat pr. trin. | BØR |
| ADM-10 | Demodata kan nulstilles pr. bruger, så flere kan afprøve forløbet uafhængigt af hinanden. | BØR |

## Platform og ikke-funktionelle krav

Demonstratoren skal kunne køre uden løbende udgifter. Kravene er derfor sat efter, hvad gratisplanerne hos Supabase og GitHub tillader.

| Id | Krav | Prioritet |
| --- | --- | --- |
| PLA-01 | Database, login og serverlogik i Supabase på gratisplanen. Projektet oprettes i Dig Jims navn og med data i en EU-region. | SKAL |
| PLA-02 | Kildekode i GitHub-repoer ejet af Dig Jims GitHub-organisation. | SKAL |
| PLA-03 | Webdelene (sporing, kundeside, ERP-simulator, administration, evt. webapp) udgives via GitHub Pages. | SKAL |
| PLA-04 | Al bygning og udgivelse sker automatisk med GitHub Actions ved ændringer i koden. Android-appen bygges dertil som APK, der kan hentes og installeres direkte. Ingen afhængighed af en bestemt PC. | SKAL |
| PLA-05 | Supabase-gratisprojekter sættes på pause efter en uges inaktivitet. Løsningen holder selv projektet aktivt, og planlagte GitHub-opgaver holdes også aktive. | SKAL |
| PLA-06 | Gratisplanen har ingen automatisk backup. Der leveres en backupprocedure for database og kode, og en gendannelse demonstreres og dokumenteres. | SKAL |
| PLA-07 | Overblik over forbrug i forhold til gratisplanens grænser (databasestørrelse, aktivitet). | BØR |
| SIK-01 | Adgangskontrol håndhæves i databasen (fx Row Level Security og serverfunktioner), ikke kun i brugerfladen. En bruger kan kun se og ændre det, rollen tillader. | SKAL |
| SIK-02 | Ingen hemmelige nøgler eller passwords i apps, websider eller kildekoderepoer. Kun offentlige klientnøgler må indgå i koden. | SKAL |
| SIK-03 | Al trafik krypteret (HTTPS). Selvregistrering slået fra: kun administratorer opretter brugere. | SKAL |
| SIK-04 | Kundens persondata (navn, e-mail, telefon, placering) krypteres i databasen. | SKAL |
| SIK-05 | Et demo-flag i databasen begrænser løsningen, så den kan evalueres fuldt ud, men ikke bruges til rigtig drift. Kun udvikleren kan slå det om. | SKAL |
| GDPR-01 | Demonstratoren bruger testdata. Hvis rigtige personer registrerer sig i en pilot, skal kravene om samtykke, indsigt og sletning (KUN-05, ADM-04) være opfyldt. | SKAL |
| SPR-01 | Alle brugerflader og beskeder på norsk bokmål. | SKAL |
| SPR-02 | Datoer vises i norsk format (dd.mm.åååå tt:mm) i lokal tid, eksport i ISO-format. | SKAL |
| SPR-03 | Kundesiden også på engelsk. | BØR |
| YDE-01 | En scanning er registreret og bekræftet på under 2 sekunder ved normal mobildækning. | SKAL |
| YDE-02 | Kundesiden indlæses på under 3 sekunder på 4G. | SKAL |
| YDE-03 | Demonstratoren skal håndtere mindst 1.000 enheder og 20 brugere. Designet må ikke forhindre senere skalering til 100.000 enheder. | SKAL |
| VED-01 | Dig Jim ejer kildekode og data og har fuld adgang til begge. | SKAL |
| VED-02 | Dokumentation: brugervejledning (norsk), driftsvejledning (opdatering, backup, gendannelse) og datamodel. | SKAL |
| VED-03 | Al dataadgang samles i ét lag, så database eller backend kan skiftes uden at omskrive brugerfladerne. | SKAL |

## Data

Datamodellen skal mindst rumme følgende. Leverandøren detaljerer den i design.

| Data | Indhold | Opbevaring |
| --- | --- | --- |
| Produkt | Varenummer, navn, model, garantiperiode | Hele levetiden |
| Enhed | Id, produkt, brik-UID, status, produktionsdato | Altid (også efter kassation) |
| Brik | UID, skrevet URL, låst ja/nej, kasseret ja/nej | Altid |
| Hændelse | Enhed, type, tidspunkt, bruger, ordre, placering, fritekst | Altid |
| Ordre og ordrelinje | Ordrenummer, kunde, produkt, antal, plukkede enheder | Ejes af ERP-simulatoren |
| Garantiregistrering | Enhed, kundenavn, e-mail, telefon, maskine, placering (krypteret), samtykke | Garantiperiode + fastsat tid, derefter anonymiseret |
| Scanning fra kundeside | Enhed, tidspunkt, resultat (ægte/mistænkelig), groft sted | Fastsat tid |
| Bruger og rolle | Navn, e-mail, rolle, aktiv | Mens brugeren er aktiv |
| Logs | Administrative handlinger, integrationskørsler, fejl | Fastsat tid |

**Enhedens historik skal være permanent.** Den overlever sletning af brugere og kunder. Persondata i den fjernes eller anonymiseres, mens selve hændelserne (hvad, hvornår, hvilken enhed) bevares.

## Leverancer, test og accept

Demonstratoren leveres i faser, så Dig Jim kan afprøve og godkende hver fase, før den næste starter.

**Tilbuddet skal indeholde**

- Svar på hvert krav-id: opfyldt, delvist (hvordan) eller ikke opfyldt.
- Valgt teknologi til app og webdele, og hvordan gratisplanernes grænser håndteres.
- Tidsplan med faser og pris pr. fase. Optioner (BØR og KAN) prissat hver for sig.
- En vurdering af, hvad der skal til for at gøre demonstratoren til en driftsløsning (platform, integration til rigtigt ERP, sikkerhed), med et groft overslag.

**Faser**

1. Design: datamodel, roller, skærmbilleder og snitfladen til ERP-simulatoren. Godkendes af Dig Jim.
2. Kerne: Supabase-projekt, GitHub-repoer med automatisk bygning, brik og enhed, mobilapp (produktion, lager, opslag).
3. ERP-simulator og plukning: produkter, ordrer, plukning i appen, forsendelse og faktura i simulatoren.
4. Sporing, kundeside og garanti.
5. Administration, selvtest, backup og dokumentation.
6. Afprøvning hos Dig Jim med rigtige brikker, telefoner og brugere.

**Accept**

- Leverandøren leverer en testplan, der dækker alle SKAL-krav, og et testdatasæt.
- Dig Jim afprøver hele forløbet fra produktion til garanti med rigtige NFC-brikker.
- En fase er godkendt, når alle SKAL-krav i fasen er afprøvet uden kritiske fejl.
- Ved aflevering demonstreres: automatisk bygning fra GitHub, backup og gendannelse (PLA-06), og at løsningen holder sig aktiv på gratisplanen (PLA-05).
- Kildekode, adgang til Supabase og GitHub samt dokumentation overdrages til Dig Jim.

## Afklaringer i designfasen

Følgende valg er truffet for demonstratoren. Detaljer står i `docs/design-phase-1.md`. Designet skal stadig godkendes af Dig Jim, før fase 2 starter.

- [x] **Omfang:** Alle slidedeler kan bruge det generelle begreb “enhed”. Demodata starter med skuffetænder.
- [x] **Brikmodel:** NTAG 216 med låsbar skrivning. Kryptografisk ægthedsbevis (NFC-07) er ikke med i demonstratoren, da kravet er BØR.
- [x] **Garanti:** 24 måneder som standard, konfigurerbart pr. produkt. Ejerskifte kræver administratorbehandling.
- [x] **Forhandlere:** Rollen `dealer` får adgang til egne kunder og enheder.
- [x] **iPhone:** Ingen native iPhone-app i demonstratoren (APP-02 er BØR). Kundesiden virker i iPhone-browser.
- [x] **Afprøvning:** 2 Android-telefoner og 10 fysiske brikker. Testdata har 20 brugere og 1.000 enheder.
- [x] **ERP-simulator:** Kunder, produkter, produktionsordrer, kundeordrer, plukning, forsendelse, følgeseddel, faktura, indbakke, CSV-import og nulstilling af demodata.
