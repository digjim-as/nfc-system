# DigJim Digital ID

Demonstrator for digitale ID’er på Dig Jims slidedeler.

## Fase 2 – kerne

Fase 1-design er godkendt. Denne gren implementerer:

- Supabase-datamodel med RLS og rollebaserede databasefunktioner
- Produktion af enheder og brik-tilknytning
- Lagerregistrering
- Opslag af enhed og hændelseshistorik
- Fælles TypeScript-datalag til web
- Android-appstruktur med produktion, lager og opslag
- GitHub Actions til web-test, byg, Pages-deploy, APK og keep-alive

## Opsætning

1. Brug det eksisterende Supabase-projekt i EU-region. Der må ikke oprettes et nyt projekt eller en ekstra database.
2. Kør `supabase/migrations/001_core.sql` i projektets `public`-skema og derefter `supabase/seed.sql`. Migreringen opretter tabeller i den eksisterende database.
3. Opret brugere i Supabase Auth og tilknyt profiler med roller. Der er ingen selvregistrering.
4. Tilføj `SUPABASE_URL` og `SUPABASE_ANON_KEY` som repo-secrets.
5. Aktivér GitHub Pages med GitHub Actions som kilde. Webbyggets base-sti er `/nfc-system/`.

## Web

```bash
cd apps/web
npm ci
cp .env.example .env.local
npm run typecheck
npm test
npm run build
```

Udfyld `.env.local` med Supabase-projektets public URL og anon-nøgle. Nøglen må ikke erstattes med service-nøglen.

## Android

Byg kræver Java 17, Android SDK og miljøvariablerne `SUPABASE_URL` og `SUPABASE_ANON_KEY`:

```bash
cd apps/android
gradle assembleDebug
```

APK’en findes derefter under `app/build/outputs/apk/debug/`.

## CI

Web- og Android-byg kører parallelt som separate jobs i `.github/workflows/ci.yml`.

## Kendte begrænsninger i fase 2

- Web-production bruger manuelt UID og kan ikke skrive eller låse NFC-brikken i standardbrowsere.
- Den fysiske låsning af NTAG 216-låsbits er ikke implementeret og verificeret endnu. NDEF-URL’en skrives, men APP-05’s komplette låsetrin skal færdiggøres og testes med rigtige brikker.
- Det eksterne Supabase-projekt og Android-bygget kræver konfiguration og værktøjer, som ikke findes i dette sandbox.
- Dealer-, kundeside-, ERP- og administrationsfunktionerne udføres i senere faser.
