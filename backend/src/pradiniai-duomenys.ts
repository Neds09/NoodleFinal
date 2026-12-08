// Pradiniai duomenys.
// 1) uzpildytiZinynus() – paleidžiant serverį užpildo žinynų lenteles (būsenos, tipai).
// 2) Paleidus „npm run seed“ – DB išvaloma ir užpildoma demonstraciniais duomenimis.
import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { existsSync } from 'fs';
import { DataSource } from 'typeorm';
import {
  Administratorius, Apdovanojimas, Atsakymas, BANDYMO_BUSENA, Dalyvis, Destytojas, GautasApdovanojimas, Kategorija,
  KLAUSIMO_TIPAS, Kursas, KURSO_BUSENA, Naudotojas, REGISTRACIJOS_BUSENA, Sertifikatas, Sprendimas, SPRENDIMO_BUSENA,
  Studentas, Testas, TestoBandymas, Uzduotis, Uzsiemimas, VISI_MODELIAI, ZINYNU_REIKSMES,
} from './modeliai';
import { galutinisPazymys, XP } from './bendra/skaiciavimai';
import { PazangosValdiklis } from './valdikliai/pazangos.valdiklis';

export async function uzpildytiZinynus(db?: DataSource) {
  const saltinis = db ?? (await prisijungti(false));
  for (const zinynas of ZINYNU_REIKSMES) {
    for (let i = 0; i < zinynas.reiksmes.length; i++) {
      await saltinis.getRepository(zinynas.lentele).save({ [zinynas.id]: i + 1, name: zinynas.reiksmes[i] });
    }
  }
  if (!db) await saltinis.destroy();
}

async function prisijungti(sinchronizuoti: boolean) {
  const db = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'noodle',
    entities: VISI_MODELIAI,
    synchronize: sinchronizuoti,
  });
  return db.initialize();
}

// Data, nutolusi nuo šiandienos per nurodytą dienų skaičių
function diena(poslinkis: number): string {
  return new Date(Date.now() + poslinkis * 86400000).toISOString().slice(0, 10);
}
function laikas(poslinkisDienomis: number): Date {
  return new Date(Date.now() + poslinkisDienomis * 86400000);
}

const SLAPTAZODIS = 'Noodle2026';

async function uzpildytiDemonstracinius() {
  const db = await prisijungti(true);
  await db.query(`TRUNCATE ${VISI_MODELIAI.map((m) => `"${db.getMetadata(m).tableName}"`).join(', ')} RESTART IDENTITY CASCADE`);
  await uzpildytiZinynus(db);
  const slaptazodis = await bcrypt.hash(SLAPTAZODIS, 10);

  // --- Kategorijos
  const sritys = ['IT', 'Kulinarija', 'Automobiliai', 'Santykiai', 'Kalbos', 'Menas', 'Muzika', 'Sportas', 'Verslas', 'Mokslas'];
  const kategorijos: Record<string, Kategorija> = {};
  for (const sritis of sritys) kategorijos[sritis] = await db.getRepository(Kategorija).save({ pavadinimas: sritis, aprasymas: `${sritis} srities kursai` });

  // --- Naudotojai (bendras įrašas Naudotojo lentelėje + rolės lentelė su tuo pačiu id)
  async function naudotojas(vardas: string, pavarde: string, pastas: string, dienuPries: number) {
    const laukai = {
      vardas, pavarde, elektroninis_pastas: pastas, slaptazodis, telefono_numeris: '+37060000000',
      registracijos_data: diena(-dienuPries), nuotrauka: null,
    };
    const n = await db.getRepository(Naudotojas).save(laukai);
    return { ...laukai, id_naudotojas: n.id_naudotojas };
  }

  const admin = await db.getRepository(Administratorius).save({
    ...(await naudotojas('Vaida', 'Morkūnienė', 'admin@noodle.lt', 120)), darbo_pradzia: diena(-120), darbo_pabaiga: null,
  });

  const destytojai: Record<string, Destytojas> = {};
  for (const [vardas, pavarde, pastas] of [
    ['Rūta', 'Kazlauskienė', 'ruta@noodle.lt'], ['Marco', 'Rossi', 'marco@noodle.lt'], ['Tomas', 'Jonaitis', 'tomas@noodle.lt'],
    ['Laura', 'Petraitė', 'laura@noodle.lt'], ['Jonas', 'Vaitkus', 'vaitkus@noodle.lt'],
  ]) {
    destytojai[vardas] = await db.getRepository(Destytojas).save({ ...(await naudotojas(vardas, pavarde, pastas, 100)), pareigos: 'Lektorius' });
  }

  const studentai: Record<string, Studentas> = {};
  for (const [vardas, pavarde, pastas, pomegiai] of [
    ['Jonas', 'Petraitis', 'jonas@noodle.lt', 'IT,Muzika'], ['Eglė', 'Kairytė', 'egle@noodle.lt', 'IT,Kulinarija'],
    ['Mantas', 'Bružas', 'mantas@noodle.lt', 'Automobiliai'], ['Lukas', 'Stankus', 'lukas@noodle.lt', 'IT'],
    ['Ieva', 'Mažeikė', 'ieva@noodle.lt', 'Kalbos'], ['Kotryna', 'Vilkaitė', 'kotryna@noodle.lt', 'Menas'],
    ['Paulius', 'Urbonas', 'paulius@noodle.lt', 'Sportas'], ['Gabija', 'Rimkutė', 'gabija@noodle.lt', 'Muzika'],
  ]) {
    studentai[vardas] = await db.getRepository(Studentas).save({
      ...(await naudotojas(vardas, pavarde, pastas, 80)), pazangos_taskai: 0,
      pomegiai: pomegiai.split(',').map((p) => kategorijos[p]),
    });
  }

  // Neaktyvi paskyra: užsiregistravo, bet dar neįvedė patvirtinimo kodo (yra tik Naudotojo įrašas)
  await naudotojas('Rokas', 'Neaktyvus', 'rokas@noodle.lt', 1);

  // --- Kursai
  async function kursas(pavadinimas: string, aprasymas: string, sritis: string, lygis: number, destytojas: Destytojas, busena: number, uzsiemimai: string[], reikalavimai: string | null = null) {
    const k = await db.getRepository(Kursas).save({
      pavadinimas, aprasymas, reikalavimai, sudetingumo_lygis: lygis, busena,
      fk_destytojas: destytojas.id_naudotojas, fk_administratorius: busena === KURSO_BUSENA.PASKELBTAS ? admin.id_naudotojas : null,
      kategorijos: [kategorijos[sritis]],
    });
    const u = [];
    for (let i = 0; i < uzsiemimai.length; i++) {
      u.push(await db.getRepository(Uzsiemimas).save({ pavadinimas: uzsiemimai[i], eiles_numeris: i + 1, fk_kursas: k.id_kursas, mokomoji_medziaga: null }));
    }
    return { kursas: k, uzsiemimai: u };
  }
  const P = KURSO_BUSENA.PASKELBTAS;
  const python = await kursas('Programavimo pagrindai su Python', 'Kintamieji, sąlygos, ciklai, funkcijos ir pirmieji projektai.', 'IT', 1, destytojai['Rūta'], P,
    ['Įvadas ir aplinkos paruošimas', 'Kintamieji ir duomenų tipai', 'Sąlygos ir ciklai']);
  const sql = await kursas('Duomenų bazės ir SQL', 'Reliacinis modelis, užklausos, normalizavimas ir indeksai.', 'IT', 2, destytojai['Rūta'], P,
    ['Reliacinis modelis', 'SELECT užklausos'], String(python.kursas.id_kursas));
  const virtuve = await kursas('Itališka virtuvė namuose', 'Šviežios makaronų tešlos, padažai ir rizoto technikos.', 'Kulinarija', 1, destytojai['Marco'], P, ['Makaronų tešla', 'Padažai']);
  await kursas('Automobilio priežiūros ABC', 'Kaip patiems pasirūpinti automobiliu: tepalai, padangos, diagnostika.', 'Automobiliai', 1, destytojai['Tomas'], P, ['Tepalai ir filtrai']);
  await kursas('Verslo anglų kalba', 'Laiškai, susitikimai ir prezentacijos anglų kalba.', 'Kalbos', 2, destytojai['Laura'], P, ['Dalykiniai laiškai']);
  await kursas('React ir TypeScript praktikumas', 'Komponentai, būsena, maršrutizavimas ir tipai.', 'IT', 3, destytojai['Rūta'], KURSO_BUSENA.LAUKIA_PATVIRTINIMO, ['Komponentai'], `${python.kursas.id_kursas},${sql.kursas.id_kursas}`);
  await kursas('Muzikos teorija pradedantiesiems', 'Natos, intervalai, akordai ir ritmas.', 'Muzika', 1, destytojai['Jonas'], KURSO_BUSENA.LAUKIA_PATVIRTINIMO, ['Natos']);

  // --- Testai
  const U = KLAUSIMO_TIPAS.UZDARAS;
  const A = KLAUSIMO_TIPAS.ATVIRAS;
  const testas1 = await db.getRepository(Testas).save({
    pavadinimas: 'Įvado testas', aprasymas: 'Python pagrindų žinių patikrinimas', atidarymo_data: diena(-30), uzdarymo_data: diena(30),
    laiko_limitas: 15, bandymu_kiekis: 2, fk_uzsiemimas: python.uzsiemimai[0].id_uzsiemimas,
    klausimai: [
      { tekstas: 'Kokia komanda Python kalboje išveda tekstą į ekraną?', tipas: U, maksimalus_ivertinimas: 2, teisingas_atsakymas: null,
        variantai: [{ tekstas: 'echo()', teisingas: false }, { tekstas: 'print()', teisingas: true }, { tekstas: 'write()', teisingas: false }, { tekstas: 'console.log()', teisingas: false }] },
      { tekstas: 'Ar Python yra interpretuojama kalba?', tipas: U, maksimalus_ivertinimas: 1, teisingas_atsakymas: null,
        variantai: [{ tekstas: 'Tiesa', teisingas: true }, { tekstas: 'Netiesa', teisingas: false }] },
      { tekstas: 'Trumpai paaiškinkite, kas yra kintamasis.', tipas: A, maksimalus_ivertinimas: 3,
        teisingas_atsakymas: 'Kintamasis yra pavadinta atminties vieta, kurioje saugoma reikšmė, ir ją galima keisti programos vykdymo metu', variantai: [] },
    ] as any,
  });
  const testas2 = await db.getRepository(Testas).save({
    pavadinimas: 'Duomenų tipų testas', aprasymas: 'Skaičiai, eilutės, sąrašai ir kortežai', atidarymo_data: diena(-20), uzdarymo_data: diena(30),
    laiko_limitas: 20, bandymu_kiekis: 1, fk_uzsiemimas: python.uzsiemimai[1].id_uzsiemimas,
    klausimai: [
      { tekstas: 'Koks yra reikšmės 3.14 tipas?', tipas: U, maksimalus_ivertinimas: 2, teisingas_atsakymas: null,
        variantai: [{ tekstas: 'int', teisingas: false }, { tekstas: 'float', teisingas: true }, { tekstas: 'str', teisingas: false }] },
      { tekstas: 'Kurie tipai yra nekeičiami (immutable)?', tipas: U, maksimalus_ivertinimas: 2, teisingas_atsakymas: null,
        variantai: [{ tekstas: 'tuple', teisingas: true }, { tekstas: 'list', teisingas: false }, { tekstas: 'str', teisingas: true }, { tekstas: 'dict', teisingas: false }] },
      { tekstas: 'Kuo skiriasi sąrašas (list) nuo kortežo (tuple)?', tipas: A, maksimalus_ivertinimas: 4,
        teisingas_atsakymas: 'Sąrašas yra keičiamas, o kortežas nekeičiamas; sąrašas rašomas laužtiniais skliaustais, kortežas paprastais', variantai: [] },
    ] as any,
  });
  await db.getRepository(Testas).save({
    pavadinimas: 'SQL užklausų testas', aprasymas: null, atidarymo_data: diena(-10), uzdarymo_data: diena(40),
    laiko_limitas: 10, bandymu_kiekis: 2, fk_uzsiemimas: sql.uzsiemimai[1].id_uzsiemimas,
    klausimai: [
      { tekstas: 'Kuri komanda naudojama duomenims išrinkti?', tipas: U, maksimalus_ivertinimas: 2, teisingas_atsakymas: null,
        variantai: [{ tekstas: 'SELECT', teisingas: true }, { tekstas: 'UPDATE', teisingas: false }, { tekstas: 'INSERT', teisingas: false }] },
    ] as any,
  });

  // --- Užduotys
  const uzduotis1 = await db.getRepository(Uzduotis).save({
    pavadinimas: 'Skaičiuotuvas', aprasymas: 'Parašykite programą, kuri sudeda, atima, daugina ir dalina du įvestus skaičius.',
    atidarymo_data: diena(-25), uzdarymo_data: diena(-5), maksimalus_ivertinimas: 10, fk_uzsiemimas: python.uzsiemimai[1].id_uzsiemimas,
  });
  const uzduotis2 = await db.getRepository(Uzduotis).save({
    pavadinimas: 'Daugybos lentelė', aprasymas: 'Naudodami ciklus išveskite daugybos lentelę nuo 1 iki 10.',
    atidarymo_data: diena(-10), uzdarymo_data: diena(14), maksimalus_ivertinimas: 10, fk_uzsiemimas: python.uzsiemimai[2].id_uzsiemimas,
  });
  await db.getRepository(Uzduotis).save({
    pavadinimas: 'Studentų lentelė', aprasymas: 'Sukurkite lentelę studentams saugoti ir parašykite tris SELECT užklausas.',
    atidarymo_data: diena(-5), uzdarymo_data: diena(20), maksimalus_ivertinimas: 10, fk_uzsiemimas: sql.uzsiemimai[0].id_uzsiemimas,
  });

  // --- Registracijos į kursus (Dalyviai)
  async function dalyvis(studentas: Studentas, k: Kursas, dienuPries: number) {
    return db.getRepository(Dalyvis).save({
      fk_studentas: studentas.id_naudotojas, fk_kursas: k.id_kursas, registracijos_data: diena(-dienuPries),
      baigtumo_procentas: 0, rizikos_lygis: 0, paskutinis_aktyvumas: laikas(-1), busena: REGISTRACIJOS_BUSENA.AKTYVI,
    });
  }
  for (const vardas of Object.keys(studentai)) await dalyvis(studentai[vardas], python.kursas, 40);
  await dalyvis(studentai['Eglė'], sql.kursas, 20);
  await dalyvis(studentai['Lukas'], sql.kursas, 20);
  await dalyvis(studentai['Eglė'], virtuve.kursas, 15);

  // --- Testų bandymai (atsakymai saugomi su įvertinimais)
  const t1 = await db.getRepository(Testas).findOneOrFail({ where: { id_testas: testas1.id_testas }, relations: ['klausimai', 'klausimai.variantai'] });
  const t2 = await db.getRepository(Testas).findOneOrFail({ where: { id_testas: testas2.id_testas }, relations: ['klausimai', 'klausimai.variantai'] });
  // balai: null – atvirasis atsakymas laukia rankinio dėstytojo vertinimo (DI buvo nepasiekiamas)
  async function bandymas(studentas: Studentas, testas: Testas, balai: (number | null)[], dienuPries: number) {
    const b = await db.getRepository(TestoBandymas).save({
      fk_studentas: studentas.id_naudotojas, fk_testas: testas.id_testas, pradzios_laikas: laikas(-dienuPries),
      pabaigos_laikas: new Date(laikas(-dienuPries).getTime() + 8 * 60000), busena: BANDYMO_BUSENA.BAIGTAS,
      bendras_ivertinimas: balai.reduce<number>((a, c) => a + (c ?? 0), 0),
    });
    const klausimai = [...testas.klausimai].sort((a, c) => a.id_klausimas - c.id_klausimas);
    for (let i = 0; i < klausimai.length; i++) {
      const k = klausimai[i];
      const pilnas = balai[i] === k.maksimalus_ivertinimas;
      await db.getRepository(Atsakymas).save({
        fk_testo_bandymas: b.id_testo_bandymas, fk_klausimas: k.id_klausimas, ivertinimas: balai[i],
        irasytas_atsakymas: k.tipas === A ? (pilnas ? k.teisingas_atsakymas : balai[i] === null ? 'Kintamasis saugo reikšmę, kurią galima keisti' : 'Nežinau tiksliai') : null,
        di_komentaras: k.tipas === A && balai[i] !== null ? (pilnas ? 'Išsamus ir teisingas atsakymas.' : 'Atsakymas neatskleidžia sąvokos.') : null,
        pasirinktiVariantai: k.tipas === U ? k.variantai.filter((v) => (pilnas ? v.teisingas : !v.teisingas)).slice(0, 1) : [],
      });
    }
  }
  await bandymas(studentai['Eglė'], t1, [2, 1, 3], 30);
  await bandymas(studentai['Eglė'], t2, [2, 2, 4], 18);
  await bandymas(studentai['Lukas'], t1, [2, 1, 2], 28);
  await bandymas(studentai['Lukas'], t2, [2, 2, 3], 15);
  await bandymas(studentai['Jonas'], t1, [2, 0, 2], 10);
  await bandymas(studentai['Kotryna'], t1, [0, 0, 1], 12);
  await bandymas(studentai['Ieva'], t1, [2, 1, 1], 6);
  await bandymas(studentai['Paulius'], t1, [2, 1, null], 4);

  // --- Pateikti sprendimai
  async function sprendimas(studentas: Studentas, uzduotis: Uzduotis, dienuPries: number, ivertinimas: number | null, busena: number) {
    await db.getRepository(Sprendimas).save({
      fk_studentas: studentas.id_naudotojas, fk_uzduotis: uzduotis.id_uzduotis, pateikimo_data: laikas(-dienuPries),
      tekstas: 'a = float(input())\nb = float(input())\nprint(a + b, a - b, a * b, a / b)', failas: null,
      ivertinimas, komentaras: ivertinimas !== null ? 'Gerai, bet trūksta dalybos iš nulio patikrinimo.' : null,
      vertino_di: false, busena,
    });
  }
  await sprendimas(studentai['Eglė'], uzduotis1, 12, 9, SPRENDIMO_BUSENA.IVERTINTA);
  await sprendimas(studentai['Eglė'], uzduotis2, 3, 10, SPRENDIMO_BUSENA.IVERTINTA);
  await sprendimas(studentai['Lukas'], uzduotis1, 10, 8, SPRENDIMO_BUSENA.IVERTINTA);
  await sprendimas(studentai['Lukas'], uzduotis2, 2, 9, SPRENDIMO_BUSENA.IVERTINTA);
  await sprendimas(studentai['Jonas'], uzduotis1, 7, null, SPRENDIMO_BUSENA.PATEIKTA);
  await sprendimas(studentai['Ieva'], uzduotis1, 2, null, SPRENDIMO_BUSENA.VELUOJAMA);

  // --- Pažanga perskaičiuojama tuo pačiu algoritmu kaip sistemoje
  const pazanga = new PazangosValdiklis(db);
  for (const d of await db.getRepository(Dalyvis).find()) await pazanga.perskaiciuotiBaigtuma(d.fk_studentas, d.fk_kursas);
  const aktyvumas: Record<string, number> = { Jonas: 1, Eglė: 0, Mantas: 18, Lukas: 2, Ieva: 2, Kotryna: 9, Paulius: 4, Gabija: 12 };
  for (const [vardas, dienos] of Object.entries(aktyvumas)) {
    await db.getRepository(Dalyvis).update({ fk_studentas: studentai[vardas].id_naudotojas }, { paskutinis_aktyvumas: laikas(-dienos) });
  }

  // --- Apdovanojimai ir sertifikatas
  const pirmas = await db.getRepository(Apdovanojimas).save({ pavadinimas: 'Pirmasis žingsnis', kriterijus: 'TESTAI:1', suteikiami_taskai: 50, fk_kursas: python.kursas.id_kursas });
  await db.getRepository(Apdovanojimas).save({ pavadinimas: 'Testų meistras', kriterijus: 'VIDURKIS:90', suteikiami_taskai: 200, fk_kursas: python.kursas.id_kursas });
  await db.getRepository(Apdovanojimas).save({ pavadinimas: 'Kurso baigėjas', kriterijus: 'BAIGTUMAS:100', suteikiami_taskai: 500, fk_kursas: python.kursas.id_kursas });
  await db.getRepository(GautasApdovanojimas).save({
    suteikimo_data: diena(-25), fk_apdovanojimas: pirmas.id_apdovanojimas, fk_studentas: studentai['Eglė'].id_naudotojas, fk_administratorius: admin.id_naudotojas,
  });
  await db.getRepository(Sertifikatas).save({
    unikalus_kodas: 'NDL-2026-0042', isdavimo_data: diena(-3),
    galutinis_pazymys: galutinisPazymys((await pazanga.kursoRezultatai(studentai['Eglė'].id_naudotojas, python.kursas.id_kursas)).vidurkisProc),
    fk_studentas: studentai['Eglė'].id_naudotojas, fk_kursas: python.kursas.id_kursas,
  });
  await db.getRepository(Dalyvis).update({ fk_studentas: studentai['Eglė'].id_naudotojas, fk_kursas: python.kursas.id_kursas }, { busena: REGISTRACIJOS_BUSENA.BAIGTA });

  // --- XP taškai apskaičiuojami pagal tas pačias taisykles kaip sistemoje:
  // visų kursų XP (testai, užduotys, baigti užsiėmimai, apdovanojimai) + 5 XP už kiekvieną mokymosi dieną
  for (const st of Object.values(studentai)) {
    let taskai = 0;
    for (const d of await db.getRepository(Dalyvis).findBy({ fk_studentas: st.id_naudotojas })) {
      taskai += (await pazanga.kursoRezultatai(st.id_naudotojas, d.fk_kursas)).kursoXp;
    }
    const [{ dienos }] = await db.query(
      `SELECT COUNT(DISTINCT diena)::int AS dienos FROM (
         SELECT pabaigos_laikas::date AS diena FROM testo_bandymas WHERE fk_studentas = $1 AND pabaigos_laikas IS NOT NULL
         UNION SELECT pateikimo_data::date FROM sprendimas WHERE fk_studentas = $1) d`,
      [st.id_naudotojas],
    );
    await db.getRepository(Studentas).update({ id_naudotojas: st.id_naudotojas }, { pazangos_taskai: taskai + dienos * XP.UZ_DIENA });
  }

  await db.destroy();
  console.log('Demonstraciniai duomenys įrašyti.');
  console.log(`Visų naudotojų slaptažodis: ${SLAPTAZODIS}`);
  console.log('Administratorius: admin@noodle.lt | Dėstytojas: ruta@noodle.lt | Studentas: jonas@noodle.lt');
}

// Paleidžiama tik per „npm run seed“
if (require.main === module) {
  if (existsSync('.env')) process.loadEnvFile('.env');
  uzpildytiDemonstracinius().catch((klaida) => {
    console.error(klaida);
    process.exit(1);
  });
}
