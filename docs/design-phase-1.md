# DigJim NFC – design i fase 1

Status: Til godkendelse hos Dig Jim.

Dette dokument er fase 1-leverancen: valgt teknologi, datamodel, roller, skærmer og grænsefladen til ERP-simulatoren. Fase 2 må ikke starte, før designet er godkendt.

## 1. Valg i designfasen

| Åbent spørgsmål | Valg |
| --- | --- |
| Omfatter brikken kun skuffetænder? | Nej. Datamodellen bruger det generelle begreb `enhet`. Demodata starter med skuffetænder, men kan senere udvides til andre slidedeler. |
| Hvilken brikmodel? | NTAG 216 med fabriksunikt UID og låsbare skrive-/låsebits efter programmering. |
| Kryptografisk ægthedsbevis? | Ikke i demonstratoren. NFC-07 er BØR. Kopikontrol sker ved kontrol af UID mod den registrerede URL og enhed. |
| Garantiperiode? | 24 måneder som standard. Perioden kan ændres pr. produkt i ERP-simulatoren og administration. Ejerskifte kræver administratorbehandling. |
| Forhandlere? | Ja. Rollen `dealer` får adgang til egne kunder, enheder og serviceregistreringer. |
| iPhone-app? | Ikke som native app i demonstratoren. APP-02 er BØR. Kundesiden er responsiv og virker i iPhone-browser. |
| Afprøvning? | Dig Jim afprøver med 2 Android-telefoner og 10 fysiske brikker. Testdatasættet har 20 brugere og 1.000 enheder. |
| ERP-funktioner? | Kunder, produkter, produktionsordrer, kundeordrer, plukning, forsendelse, følgeseddel, faktura, indbakke, CSV-import og nulstilling af demodata. |

## 2. Teknologi og arkitektur

- **Android:** native Kotlin med Jetpack Compose og telefonens NFC-API.
- **Web:** React, Vite og TypeScript. Én statisk SPA med separate områder til kontor, kundeside, ERP-simulator og administration.
- **Backend:** Supabase Postgres, Auth, Row Level Security og Edge Functions.
- **Betaling:** Ingen. Faktura i ERP-simulatoren er et demodokument uden betaling.
- **E-mail:** Supabase Edge Function med Brevo Free som transport og databehandling i EU. Kvitteringen sendes fra Dig Jim som producent, fx fra `garanti@digjim.com`. Nøglen lagres som Supabase-secret, ikke i kildekoden.
- **Hosting:** GitHub Pages for webdelene og GitHub Actions for bygning, test og APK-release.
- **Base-sti:** `/nfc-system/`.
- **Kundeside-URL:** `/nfc-system/customer/?id=<tilfeldig-uuid>`.
- **Android applicationId:** `com.digjim.digitalid`.

Forslag til struktur:

```text
apps/android/       Android-app
apps/web/           React-webappen og fælles datalag
supabase/           Migrationer, Edge Functions, RLS og testdata
docs/               Design og driftsdokumentation
.github/workflows/  Byg, test, deploy og release
```

Brugerfladerne må ikke kalde Supabase-tabeller direkte. De bruger det fælles datalag, som igen bruger dokumenterede funktioner og Edge Functions.

## 3. Roller og adgang

Login sker med e-mail og password. Der er ingen selvregistrering. Administrator opretter brugere og tildeler roller.

| Rolle | Hovedadgang |
| --- | --- |
| `production` | Læse produkter og produktionsordrer, knytte brik til enhed og registrere produktion. |
| `warehouse` | Registrere lagerplacering, se kundeordrer, plukke enheder og registrere forsendelsesklar ordre. |
| `office` | Søge og følge enheder, se historik, ordrer, lager, kopier og garantier samt eksportere CSV. |
| `service` | Slå enheder op og registrere service, udskiftning og reklamation. |
| `dealer` | Som service, men kun egne kunder og enheder. |
| `administrator` | Brugere, roller, indstillinger, overblik over driften, audit-log, eksport og kundedata efter behov. |
| Kundeside | Ingen login. Kun offentlige enhedsdata og kontrolleret garantiregistrering. |

RLS og databasefunktioner håndhæver adgangen. service-nøglen bruges kun i server-side Edge Functions.

## 4. Datamodel

Alle id'er er tilfældige UUID'er. Løbenumre bruges ikke som offentlige enheds-id'er.

| Tabel | Hovedindhold og relationer |
| --- | --- |
| `profiles` | Supabase Auth-id, navn, e-mail, rolle og aktiv-flag. |
| `products` | Varenummer, navn, model, garantiperiode og aktiv-flag. |
| `units` | Tilfældigt id, produkt, serienummer, status, produktionsdato og oprettet tidspunkt. |
| `tags` | Brik-id, fabriks-UID, skrevet URL, låst-flag og kasseret-flag. |
| `tag_assignments` | Historisk tilknytning mellem brik og enhed med tidspunkt og årsag. |
| `production_orders` | Ordrenummer, produkt, antal og status. |
| `production_order_units` | Knytning mellem produktionsordre og producerede enheder. |
| `customers` | Navn, adresse, kontakt, e-mail, telefon og eventuel dealer-ejer. |
| `sales_orders` | Ordrenummer, kunde og status. |
| `sales_order_lines` | Ordre, produkt og antal. |
| `order_picks` | Plukket enhed pr. ordrelinje med tidspunkt. En enhed kan kun plukkes én gang på tværs af alle ordrer; dubletter afvises. |
| `shipments` | Ordre, forsendelsestidspunkt og følgeseddel med enheds-id'er. |
| `invoices` | Ordre, fakturanummer, status og udstedelsestidspunkt. |
| `events` | Permanent hændelseshistorik med enhed, type, tidspunkt, bruger, ordre, placering og fritekst. |
| `warranty_registrations` | Én registrering pr. enhed med kundedata, samtykke, privatlivspolitik-version og udløbsdato. |
| `customer_scans` | Tidspunkt, resultat og grov region for kundeside-scanninger. |
| `integration_messages` | Automatiske beskeder til ERP-indbakken med payload og behandlingsstatus. |
| `settings` | Garanti, misbrugsbegrænsning, kontaktdata og demo-flag. |
| `audit_logs` | Hvem gjorde hvad, på hvilket objekt og hvornår. |

Vigtige regler:

- `units.id` er det offentlige, tilfældige id i kundeside-URL'en.
- En brik kan kun være aktiv tilknyttet én enhed ad gangen. Tidligere tilknytninger beholdes i `tag_assignments`.
- En enhed slettes ikke. Kassation og ny brik registreres som hændelser.
- `events` har permanent historik og må ikke kaskade-slettes ved sletning af bruger eller kunde.
- Kundens navn, e-mail, telefon og placering krypteres i databasen. Dekryptering sker kun gennem en auditeret administratorfunktion.
- Garantiperioden + en fastsat opbevaringsfrist styrer anonymisering af kundedata. Hændelserne bevares.

## 5. NFC og ægthed

1. Produktionen scanner en ny brik og læser UID og eventuel eksisterende NDEF-URL.
2. Appen opretter eller finder enheden og genererer en tilfældig UUID-baseret kundeside-URL.
3. Appen skriver URL'en til brikken og låser brikken i samme arbejdsgang.
4. UID, skrevet URL og tilknytning gemmes. Produktion registreres som en permanent hændelse.
5. Ved senere scanning sammenholder appen brikkens UID og URL med databasen. Hvis de ikke passer, markeres scanningen som mulig kopi, og handlingen afvises eller flagges efter regel.
6. Kundesiden åbner uden login og henter kun produktnavn, produktionsdato, enhedsstatus og Dig Jims kontaktoplysninger.
7. Ukendt id, kasseret brik eller ugyldig tilknytning giver en klar advarsel. Ingen tidligere kundedata vises.

NTAG 216 understøtter ikke SUN. Derfor er den kryptografiske kontrol i NFC-07 ikke en del af demonstratoren. Kundesiden kan uden app ikke kontrollere brikkens UID og kan derfor ikke opdage en kopi, der har kopieret en gyldig URL. Kopikontrollen sker i appen ved sammenholdning af UID og URL. Denne begrænsning accepteres for demonstratoren. Fysisk brikmodel, montering og holdbarhed verificeres med rigtige brikker i fase 6.

## 6. Brugerflader

### Android-app

- Login
- Produktion: scan, produkt/produktionsordre, skriv og lås brik
- Lager: placering og lagerregistrering
- Plukning: ordre, scanning, antalskontrol og færdigplukket-status
- Service: service, udskiftning og reklamation
- Opslag: produkt, status og historik
- Kontinuerlig scanning med lyd, vibration og farve
- Indbygget hjælp og forståelige fejltekster

### Kontor – `/nfc-system/office/`

- Enhedsoversigt med filtre
- Søgning på enhed, UID, ordre, kunde og serienummer
- Tidslinje med alle hændelser
- Lager-, ordre-, kopi- og garantioversigt
- CSV/Excel-eksport

### Kundeside – `/nfc-system/customer/`

```text
DigJim Digital ID
[ Ægte Dig Jim-del / Advarsel ]
Produkt: <produktnavn>
Produktionsdato: <dato>

[ Registrer garanti ]
Navn, e-mail, telefon, maskine og placering
Samtykke og link til privatlivspolitik
[ Send registrering ]
```

Efter registrering vises kvittering på skærmen, og der sendes en e-mail med garantiperiode. Siden understøtter norsk og engelsk.

### ERP-simulator – `/nfc-system/erp/`

- Tydelig DEMOMARKERING
- Kunderegister
- Produktregister
- Produktionsordrer
- Kundeordrer og ordrelinjer
- Forsendelse og følgeseddel
- Fakturaoversigt
- Indbakke med beskeder fra DigJim NFC
- CSV-import med validering og fejlrapport
- Én-klik-nulstilling af demodata

### Administration – `/nfc-system/admin/`

- Brugere, roller, deaktivering og password-nulstilling
- Brik- og enhedssøgning
- Kundedata, indsigtsret og sletning/anonymisering
- Oversikt over driften og integrationsfejl
- Audit-log
- Indstillinger
- Selvtest af hele forløbet

## 7. ERP-grænseflade

ERP-simulatoren ejer kunder, produkter, ordrer, forsendelser og fakturaer. DigJim NFC ejer enheder, brikker, hændelser, garantier og scanninger.

Udvekslingen går gennem dokumenterede databasefunktioner og Edge Functions i datalaget. Brugerflader kalder ikke ERP-tabellerne direkte.

| Operation | Retning | Formål |
| --- | --- | --- |
| Hent produkter | ERP → NFC | Produktvalg i produktion og plukning |
| Hent produktionsordrer | ERP → NFC | Knyt produktion til ordre |
| Registrer produceret enhed | NFC → ERP | Opdatere antal produceret og oprette indbakke-besked om producerede enheder |
| Levere lageroverblik | NFC → ERP | Lagerstatus pr. produkt i ERP-simulatoren og kontoret |
| Hent kundeordrer og linjer | ERP → NFC | Plukning i appen |
| Registrer pluk | NFC → ERP | Validere produkt, dublet og overskud |
| Ordre færdigplukket | NFC → ERP | Gøre ordren klar til forsendelse og oprette indbakke-besked |
| Send ordre | ERP → NFC | Oprette følgeseddel og registrere forsendelse |
| Fakturer sendt ordre | ERP | Oprette fakturadokument |
| Kopi eller afvigelse | NFC → ERP | Oprette indbakke-besked |

CSV-import dækker produkter, produktionsordrer og kundeordrer. Eksempelfiler og fejlrapport leveres i fase 3.

## 8. Sikkerhed, drift og gratisplaner

- RLS og serverfunktioner håndhæver rolleadgang.
- Ingen service-nøgler, krypteringsnøgler eller passwords i kildekode eller apps.
- Demo-flaget begrænser løsningen mod rigtig drift og kan kun ændres af udvikleren via service-side funktion.
- Kundesiden har ratebegrænsning og robottjek.
- I demonstratoren sendes e-mail kun til testadresser. SPF/DKIM for Dig Jims domæne etableres før pilot/drift.
- Samtykke og privatlivspolitik-version gemmes ved garantiregistrering.
- Kundedata anonymiseres efter fastsat frist, mens enhedshistorikken bevares.
- GitHub Actions pinger Supabase med jævne mellemrum for at modvirke pause på gratisplanen.
- Backup tages med Supabase CLI/`pg_dump`, krypteres og opbevares af Dig Jim. Gendannelse demonstreres i fase 5.
- Én fælles version bruges i web, app og datalag. Tagget `v<yymmdd><x>` udløser byg og release.

## 9. Godkendelse af fase 1

Følgende skal godkendes:

- Datamodel og permanente historikregler
- Roller og adgang
- NFC- og kopikontrollflow
- Skærmer og navigation
- ERP-grænseflade og ejerskab af data
- Teknovalg og drift på gratisplaner

Når Dig Jim har godkendt designet, kan fase 2 med Supabase-projekt, repo-struktur, automatisk bygning samt produktion, lager og opslag i Android-appen starte.
