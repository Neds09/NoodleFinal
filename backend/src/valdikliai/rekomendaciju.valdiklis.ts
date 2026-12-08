// Rekomendacijų valdiklis (Nedas Liutkus)
// PA: Rekomenduoti kursą.
// Rekomendacijos balas skaičiuojamas pagal: pomėgių sritis, baigtų kursų kategorijas ir sudėtingumą,
// kursų, kuriuose studento rezultatai geri, kategorijas, panašių studentų (turinčių bendrų kursų)
// pasirinkimus ir populiarumą. Jei duomenų nepakanka – pateikiami populiariausi kursai.
import { Controller, Get } from '@nestjs/common';
import { DataSource, In, Not } from 'typeorm';
import { reikalavimuId, rekomendacijosBalas } from '../bendra/skaiciavimai';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import { Dalyvis, Kursas, KURSO_BUSENA, REGISTRACIJOS_BUSENA, Studentas } from '../modeliai';
import { PazangosValdiklis } from './pazangos.valdiklis';

@Controller()
export class RekomendacijuValdiklis {
  constructor(private db: DataSource, private pazanga: PazangosValdiklis) {}

  @Get('rekomendacijos')
  @Role('Studentas')
  async rekomenduoti(@Naudotojas() as: PrisijungesNaudotojas) {
    // 1. Surenkami studento duomenys
    const studentas = await this.db.getRepository(Studentas).findOne({ where: { id_naudotojas: as.id }, relations: ['pomegiai'] });
    const pomegiai = studentas?.pomegiai.map((k) => k.id_kategorija) ?? [];
    const dalyviai = await this.db.getRepository(Dalyvis).find({ where: { fk_studentas: as.id }, relations: ['kursas', 'kursas.kategorijos'] });
    const jauKursuose = dalyviai.map((d) => d.fk_kursas);

    const baigti = dalyviai.filter((d) => d.busena === REGISTRACIJOS_BUSENA.BAIGTA || d.baigtumo_procentas >= 100);
    const baigtuKursuKategorijos = baigti.flatMap((d) => d.kursas.kategorijos.map((k) => k.id_kategorija));
    const auksciausiasBaigtasLygis = Math.max(0, ...baigti.map((d) => d.kursas.sudetingumo_lygis));

    const geruRezultatuKategorijos: number[] = [];
    for (const d of dalyviai) {
      const r = await this.pazanga.kursoRezultatai(as.id, d.fk_kursas);
      if (r.vidurkisProc !== null && r.vidurkisProc >= 70) geruRezultatuKategorijos.push(...d.kursas.kategorijos.map((k) => k.id_kategorija));
    }

    // Panašūs studentai – tie, kurie mokosi bent viename tame pačiame kurse
    const panasus = jauKursuose.length
      ? (await this.db.getRepository(Dalyvis).find({ where: { fk_kursas: In(jauKursuose), fk_studentas: Not(as.id) } })).map((d) => d.fk_studentas)
      : [];
    const panasiuAibe = new Set(panasus);

    // 2. Atrenkami kandidatai: paskelbti kursai, į kuriuos studentas dar neužsiregistravęs
    const kursai = await this.db.getRepository(Kursas).find({
      where: { busena: KURSO_BUSENA.PASKELBTAS }, relations: ['kategorijos', 'sudetingumoLygis', 'destytojas'],
    });
    const pakankamaiDuomenu = pomegiai.length > 0 || dalyviai.length > 0;

    // 3. Apskaičiuojami rekomendacijų balai
    const rekomendacijos = [];
    for (const kursas of kursai) {
      if (jauKursuose.includes(kursas.id_kursas) || kursas.fk_destytojas === as.id) continue;
      const kursoDalyviai = await this.db.getRepository(Dalyvis).findBy({ fk_kursas: kursas.id_kursas });
      const { balas, priezastys } = rekomendacijosBalas({
        kursoKategorijos: kursas.kategorijos.map((k) => k.id_kategorija),
        kursoLygis: kursas.sudetingumo_lygis,
        pomegiai, baigtuKursuKategorijos, geruRezultatuKategorijos, auksciausiasBaigtasLygis,
        panasiuStudentuSkaicius: kursoDalyviai.filter((d) => panasiuAibe.has(d.fk_studentas)).length,
        dalyviuSkaicius: kursoDalyviai.length,
      });
      const reikalavimai = reikalavimuId(kursas.reikalavimai);
      const truksta = reikalavimai.filter((id) => !baigti.some((d) => d.fk_kursas === id));
      rekomendacijos.push({
        id_kursas: kursas.id_kursas,
        pavadinimas: kursas.pavadinimas,
        aprasymas: kursas.aprasymas,
        sudetingumas: kursas.sudetingumoLygis.name,
        kategorijos: kursas.kategorijos,
        destytojas: `${kursas.destytojas.vardas} ${kursas.destytojas.pavarde}`,
        dalyviuSkaicius: kursoDalyviai.length,
        // Kursai, kurių reikalavimai dar neįvykdyti, rekomenduojami žemiau
        balas: pakankamaiDuomenu ? Math.round((balas - (truksta.length ? 2 : 0)) * 100) / 100 : kursoDalyviai.length,
        priezastis: pakankamaiDuomenu ? (priezastys.join(', ') || 'populiarus kursas') + (truksta.length ? ' (reikia baigti reikalaujamus kursus)' : '') : 'populiarus kursas',
      });
    }

    rekomendacijos.sort((a, b) => b.balas - a.balas);
    return { personalizuota: pakankamaiDuomenu, kursai: rekomendacijos.slice(0, 6) };
  }
}
