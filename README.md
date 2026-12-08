# IS „Noodle“ – mokymosi kursų sistema

KTU P170B114 „Informacinių sistemų pagrindai“, komanda „Noodle“.
Technologinis projektas (L4): veikianti sistema, realizuojanti visus 29 panaudojimo atvejus.

| Dalis | Technologijos |
|---|---|
| Naudotojo sąsaja (View) | React 18, TypeScript, Tailwind CSS, shadcn/ui |
| Serveris (Controller) | NestJS 10, TypeScript, Zod (duomenų validacija) |
| Duomenys (Model) | PostgreSQL 16, TypeORM |
| Išorinės sąsajos | Google Gemini API (DI vertinimas), SMTP el. paštas |

## Paleidimas

### A būdas – viskas Docker konteineriuose

Reikia tik **Docker** (Docker Desktop).

```bash
docker compose up --build -d                                   # sistema, PostgreSQL ir Mailpit
docker compose exec sistema node dist/pradiniai-duomenys.js    # demonstraciniai duomenys
```

- Sistema: http://localhost:3000
- Visi sistemos laiškai (registracijos kodai, sertifikatų PDF): http://localhost:8025 (Mailpit)

DI vertinimui prieš paleidimą nustatykite aplinkos kintamąjį `GEMINI_API_KEY`.

### B būdas – kūrimo režimas be Docker sistemai

Reikia: **Node.js 20+** ir **PostgreSQL**.

1. Duomenų bazė: `docker compose up -d duomenu-baze el-pastas` arba įdiekite PostgreSQL ir sukurkite DB `noodle`
   (naudotojas `postgres`, slaptažodis `postgres`). Be el. pašto serverio laiškai rodomi serverio konsolėje.
2. Serveris:

```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run seed              # sukuria lenteles ir įrašo demonstracinius duomenis
npm run start:dev         # http://localhost:3000/api
```

3. Naudotojo sąsaja:

```bash
cd frontend
npm install
npm run dev               # atidarykite http://localhost:5173
```

Gynimui galima paleisti ir vienu adresu: `cd frontend && npm run build`, tada serveris
pats pateikia sąsają adresu http://localhost:3000.

### Testai

```bash
cd backend && npm test                       # vienetų testai (Jest): įvertinimo, XP, rizikos ir rekomendacijų skaičiavimai
python3 testai/e2e/scenarijai.py ekranai     # naršyklės scenarijai (Playwright) visiems panaudojimo atvejams;
                                             # paleidžiami ant ką tik užpildytos DB (npm run seed), serverio žurnalas – /tmp/srv.log
```

### Demonstraciniai naudotojai

Visų slaptažodis: **Noodle2026**

| Rolė | El. paštas |
|---|---|
| Administratorius | admin@noodle.lt |
| Dėstytojas | ruta@noodle.lt (kursai „Python“, „SQL“) |
| Studentas | jonas@noodle.lt, egle@noodle.lt, lukas@noodle.lt ... |
| Neaktyvi paskyra (nepatvirtinta kodu) | rokas@noodle.lt |

Galiojantis sertifikatas tikrinimui: `NDL-2026-0042` (arba http://localhost:3000/#/sertifikatas?kodas=NDL-2026-0042 – tokia nuoroda yra sertifikato QR kode).

### Rolės

Teisės hierarchinės: Studentas < Dėstytojas < Administratorius. Kiekvienam veiksmui valdiklyje nurodoma
minimali rolė (`@Role('Studentas')` ir t. t.), o aukštesnė rolė gali atlikti visus žemesnės rolės veiksmus
(pvz. dėstytojas gali užsiregistruoti į kitą kursą kaip studentas). Studentą dėstytoju patvirtina administratorius
naudotojų sąraše.

### Dirbtinis intelektas

Į `backend/.env` įrašykite `GEMINI_API_KEY` (nemokamą raktą galima gauti Google AI Studio).
Be rakto DI laikomas nepasiekiamu: atvirieji testo atsakymai lieka laukti dėstytojo vertinimo
(dėstytojas juos įvertina testo rezultatų lange), o užduoties sprendimą dėstytojas vertina rankiniu būdu. Tai yra sekų diagramose aprašytas
alternatyvus scenarijus „DI nepasiekiamas“.

## Kodo struktūra (MVC)

```
backend/src/
  modeliai/        «Entity» – po vieną klasę kiekvienai DB lentelei (Model)
  valdikliai/      «control» – 13 valdiklių iš analizės diagramų (Controller)
  sasajos/         «boundary» – DI sąsaja ir El. pašto sąsaja (išorinės sistemos)
  bendra/          prisijungimo / teisių tikrinimas, failai, pagalbinės funkcijos
  bendra/skaiciavimai.ts  grynos skaičiavimo funkcijos (testuojamos Jest: skaiciavimai.spec.ts)
  pradiniai-duomenys.ts   žinynų ir demonstracinių duomenų įrašymas
frontend/src/
  pages/<posistemė>/      «boundary» – 35 langai iš navigavimo plano (View), vienas langas = vienas failas
  components/             bendri elementai (puslapio karkasas, mygtukai, lentelės)
  lib/                    kreipiniai į serverį, prisijungimas
duomenu-baze/schema.sql   DB schema (sugeneruota iš veikiančios DB)
testai/e2e/scenarijai.py  naršyklės scenarijai visiems panaudojimo atvejams
Dockerfile, docker-compose.yml  paleidimas konteineriuose
```

Kiekvieno valdiklio ir lango failo viršuje komentaru nurodyta, kuriuos panaudojimo atvejus jis realizuoja.

### Valdikliai → failai

| Valdiklis (analizės diagramos) | Failas | Panaudojimo atvejai |
|---|---|---|
| Autentifikacijos valdiklis | `autentifikacijos.valdiklis.ts` | Prisijungti, Registruotis, Atsijungti |
| Profilių valdiklis | `profiliu.valdiklis.ts` | Peržiūrėti / Redaguoti / Šalinti profilį |
| Sertifikatų valdiklis | `sertifikatu.valdiklis.ts` | Išduoti, Patikrinti sertifikatą |
| Kursų valdiklis | `kursu.valdiklis.ts` | Peržiūrėti, Sukurti, Redaguoti, Patvirtinti kursą |
| Užsiėmimų valdiklis | `uzsiemimu.valdiklis.ts` | Įkelti mokomąją medžiagą |
| Rekomendacijų valdiklis | `rekomendaciju.valdiklis.ts` | Rekomenduoti kursą |
| Testų valdiklis | `testu.valdiklis.ts` | Sukurti, Redaguoti, Šalinti, Spręsti testą, Peržiūrėti įvertinimą |
| DI vertinimo valdiklis | `di-vertinimo.valdiklis.ts` | Spręsti testą, Įvertinti užduotį |
| Užduočių valdiklis | `uzduociu.valdiklis.ts` | Pateikti, Sukurti, Redaguoti, Šalinti, Įvertinti užduotį |
| Pažangos valdiklis | `pazangos.valdiklis.ts` | Peržiūrėti pažangą, lyderių lentelę |
| Statistikos valdiklis | `statistikos.valdiklis.ts` | Peržiūrėti kurso statistiką |
| Apdovanojimų valdiklis | `apdovanojimu.valdiklis.ts` | Skirti apdovanojimus |
| Rizikos vertinimo valdiklis | `rizikos-vertinimo.valdiklis.ts` | Nustatyti rizikos studentus |

## Duomenų bazė

Lentelės kuriamos iš `backend/src/modeliai` ir atitinka ataskaitos DB schemą: 18 pagrindinių lentelių,
6 žinynų lentelės (`kurso_busena`, `sudetingumo_lygis`, `klausimo_tipas`, `bandymo_busena`,
`sprendimo_busena`, `registracijos_busena`) ir 3 jungiamosios lentelės (`kurso_kategorija`,
`studento_kategorija`, `pasirenka`). Lietuviškos raidės pavadinimuose pakeistos lotyniškomis
(pvz. „Užsiėmimas“ → `uzsiemimas`).

---
Kodas parengtas naudojant DI įrankį (Claude); dėstytojas leido DI naudojimą.
