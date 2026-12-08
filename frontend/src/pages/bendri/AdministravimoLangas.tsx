// Langas: Administravimo langas
// Panaudojimo atvejai: Patvirtinti kursą, Šalinti profilį, Skirti apdovanojimus, Nustatyti rizikos studentus, Išduoti sertifikatą
// Navigacija: → Laukiančių kursų sąrašo, Naudotojų sąrašo, Apdovanojimų valdymo, Rizikos studentų, Sertifikato išdavimo langai
// Lange taip pat rodoma visos platformos statistika (Statistikos valdiklis).

import { AlertTriangle, Award, ClipboardCheck, FileBadge, Users } from "lucide-react";
import { MenuTile, Page, TikRolems } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDuomenys } from "@/lib/naudok";
import { Rodiklis } from "@/pages/pazanga/Rodiklis";

export function AdministravimoLangas() {
  return (
    <Page langas="Administravimo langas" title="Administravimas" subtitle="Platformos valdymo funkcijos ir statistika.">
      <TikRolems min="Administratorius">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MenuTile to="/admin/laukiantys-kursai" icon={<ClipboardCheck />} title="Kursai, laukiantys patvirtinimo" text="Peržiūrėkite ir patvirtinkite kursus" />
          <MenuTile to="/admin/naudotojai" icon={<Users />} title="Naudotojai" text="Paskyrų šalinimas ir dėstytojų patvirtinimas" />
          <MenuTile to="/admin/apdovanojimai" icon={<Award />} title="Apdovanojimai" text="Taisyklės ir apdovanojimų skyrimas" />
          <MenuTile to="/admin/rizika" icon={<AlertTriangle />} title="Rizikos studentai" text="Studentai, kuriems reikia pagalbos" />
          <MenuTile to="/admin/sertifikatai" icon={<FileBadge />} title="Sertifikatų išdavimas" text="Išduokite kurso baigimo sertifikatą" />
        </div>
        <PlatformosStatistika />
      </TikRolems>
    </Page>
  );
}

function PlatformosStatistika() {
  const { duomenys: s } = useDuomenys("/statistika/platforma");
  if (!s) return null;
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Platformos statistika</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Rodiklis pavadinimas="Naudotojų" reiksme={String(s.naudotoju)} paaiskinimas={`studentų ${s.studentu}, dėstytojų ${s.destytoju}, adm. ${s.administratoriu}`} />
        <Rodiklis pavadinimas="Aktyvių studentų per 30 d." reiksme={String(s.aktyviu30d)} paaiskinimas="prisijungė ar mokėsi savo kursuose" />
        <Rodiklis pavadinimas="Paskelbtų kursų" reiksme={String(s.paskelbtuKursu)} paaiskinimas={`laukia patvirtinimo: ${s.laukianciuKursu}`} />
        <Rodiklis pavadinimas="Registracijų į kursus" reiksme={String(s.registraciju)} />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Populiariausi kursai</CardTitle></CardHeader>
        <CardContent className="space-y-1 text-sm">
          {s.populiariausiKursai.map((k: any, i: number) => (
            <div key={k.id_kursas} className="flex justify-between"><span>{i + 1}. {k.pavadinimas}</span><span className="text-muted-foreground">{k.dalyviu} dalyv.</span></div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
