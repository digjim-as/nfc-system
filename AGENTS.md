# AGENTS.md – DigJim NFC

## 1. Projektet

- DigJim Digital ID er en demonstrator for digitale ID'er på Dig Jims slidedeler.
- Løsningen skal bevise ægthed, håndtere garanti og spore enheder fra produktion til service.
- Demonstratoren bruger Supabase gratisplan, GitHub Actions og GitHub Pages uden løbende udgifter.
- Android-appen er native Kotlin/Jetpack Compose. Webdelene er React/Vite/TypeScript.
- Backend er Supabase Postgres, Auth, RLS og Edge Functions.
- Brug kun det eksisterende Supabase-projekt og dets database. Der må ikke oprettes en ekstra database.
- ERP-simulatoren er en selvstændig demowebapp med et dokumenteret grænseflade til DigJim NFC.
- Fase 1 er godkendt og merget. Fase 2 implementerer Supabase-kernen, Android-produktion, lager og opslag samt automatisk bygning.

## 2. Struktur

| Sti | Indhold | Rolle |
| --- | --- | --- |
| `apps/android/` | Android-app i Kotlin | Mobil brugerflade og NFC |
| `apps/web/` | React-webapp | Kontor, kundeside, ERP-simulator og administration |
| `supabase/` | Migrationer, RLS, Edge Functions og testdata | Database og serverlogik |
| `docs/` | Design-, bruger- og driftsdokumentation | Projektets dokumentation |
| `.github/workflows/` | Byg, test, deploy og release | Automatisk CI/CD |
| `AGENTS.md` | Dette regelsæt | Projektets fælles hukommelse |

Låste værdier:

- Android `applicationId`: `com.digjim.digitalid`
- GitHub Pages base-sti: `/nfc-system/`
- Versionsformat: `v<yymmdd><x>`

Kilde og byg-output holdes adskilt. Byg-artefakter committes aldrig.

## 3. Konventioner

- Brugertekster og fejlbeskeder: norsk bokmål. Kundesiden understøtter også engelsk.
- Kodekommentarer og interne navne: engelsk.
- Dokumentation: dansk, bortset fra brugervejledning og driftsvejledning, som skal være på norsk.
- Datoer vises som `dd.mm.åååå tt:mm` i lokal tid. Eksport bruger ISO-format.
- Design-tokens defineres ét sted og gen bruges over alt. Ingen hardkodede farver, typografier eller afstande i enkeltsider.
- Kontrast og kantfarver skal være tydelige i dårligt lys.
- Layout: mobilførst i appen og responsivt på web.
- En afvist forretningsregel vises som besked, ikke som teknisk fejl.
- Fejl vises altid med forståelig brugertekst, aldrig rå tekniske stakke.

## 4. Datalag – invariant

- UI'et kender kun funktionerne i datalaget og objektene, de returnerer.
- Ingen side kalder backend-tabeller direkte, kender tabel-/kolonnenavne eller bygger REST-URL'er.
- Alle fejl kastes som en samlet fejltype med brugertekst på norsk bokmål.
- ERP-simulatoren og DigJim NFC kommunikerer kun gennem den dokumenterede grænseflade.
- Skiftes backend, skrives kun datalaget om – UI'erne er urørte.

## 5. Versionsregel

- Format: **`v<yymmdd><x>`**, hvor `x` er et løbende bogstav inden for samme dag.
- Én fælles version i alle dele samtidig, inklusive cache-busterne `?v=`.
- Bump-PR merges før tagget. Tag `v<version>` push → CI bygger artefakt og release.
- Build-nummer afledes deterministisk af tagget og går aldrig baglæns.

## 6. Secrets

- Nøgler står aldrig i koden. Koden bruger placeholders; værdierne bor udelukkende i repo- eller Supabase-secrets.
- CI injicerer dem ved build og fejler med det samme, hvis et secret mangler eller er tomt.
- Ingen service-nøgler, krypteringsnøgler, brik-nøgler eller private nøgler i repoet eller apps.
- Sikkerheden ligger i backend'ens adgangsregler, RLS og auditerede server-side funktioner.

## 7. Afhængigheder

- Tilføj kun nye afhængigheder, når det er nødvendigt – preferér eksisterende packages.
- En ny afhængighed begrundes altid i PR-beskrivelsen.
- Ingen hemmeligheder eller nøgler i afhængigheds- eller build-konfiguration.

## 8. Byg, deploy og udgivelse

- Deploy kun via det definerede CI-workflow ved merge til `main`.
- Base-stien i builds skal være `/nfc-system/` og matche hosting-stien.
- Artefakter bygges kun af CI. APK lægges på release ved versions-tag.
- Udgivelse af ny version: opret tag fra Dig Jims egen konto.
- Efter hver deploy verificeres det deployede output live: version, stier, indhold og ændrede funktioner.

## 9. Test og verificering

- Inden merge: snævreste relevante tjek først, derefter lint, typecheck, build og relevante integrationstests.
- NFC-flow testes med rigtige brikker og telefoner i fase 6.
- Efter deploy: live-tjek af den deployede version og de ændrede funktioner.
- Selvtest og testdata skal kunne genskabe hele forløbet fra produktion til garanti.

## 10. Git-arbejdsgang

- Aldrig direkte push til `main` – alt via task-branch (`vibe/<opgave>-<suffix>`) → PR → godkendelse → merge.
- Kun de filer, opgaven ændrer, committes. Ingen `git add -A` og ingen irrelevante ændringer.
- Force-push kun på egne PR-branches med `--force-with-lease`.

## 11. Commit-beskedstil

- Én logisk ændring pr. commit – små, fokuserede commits.
- Imperativ stil på norsk, fx `Design: præciser datamodellen`.
- Versionsbump nævnes, når det hører til opgaven.

## 12. PR-tjekliste

En PR er klar til gennemgang, når:

- Beskrivelsen har **Summary** og **Verification**.
- Tilknyttede issues lukkes med `Closes #<nummer>`.
- Kun opgavens filer er med.
- PR'en står som draft, indtil den er klar til gennemgang.

## 13. Lærdom / faldgruber

- En forkert GitHub Pages base-sti får klienten til at hente kode fra et forkert sted.
- Supabase-gratisprojekter kan sættes på pause efter inaktivitet; planlagt keep-alive er derfor påkrævet.
- UID og URL skal altid kontrolleres sammen for at opdage mulige kopier.
- Enhedens historik er permanent. Persondata anonymiseres, men hændelserne slettes ikke.
- Kundedata krypteres, og dekryptering kræver administratorrolle og audit-log.
