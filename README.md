# IS „Noodle“

Mokymosi kursų valdymo sistema (KTU P170B114, informacinių sistemų pagrindai). Serverio dalis – NestJS + TypeORM + PostgreSQL,
naudotojo sąsaja – React + Vite + Tailwind.

## Paleidimas (kūrimo režimas)

Reikia: **Node.js 20+** ir **PostgreSQL** (duomenų bazė `noodle`, naudotojas `postgres`, slaptažodis `postgres`).

```bash
cd backend && npm install && npm run start:dev    # http://localhost:3000/api
cd frontend && npm install && npm run dev         # http://localhost:5173
```

## Posistemės

Sistema kuriama posistemėmis. Šioje versijoje yra **Kursų posistemė**: kursų katalogas, filtravimas, kurso aprašas,
registracija į kursą, kurso kūrimas ir redagavimas, užsiėmimai ir mokomoji medžiaga, kurso tvirtinimas administratoriui.
Kitos posistemės (naudotojai, užduotys, testai, pažanga) pridedamos vėlesniais commit'ais.
