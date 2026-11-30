// Langas: Mano kursų sąrašo langas
// Panaudojimo atvejai: Sukurti kursą, Redaguoti kursą, Peržiūrėti kurso statistiką (dėstytojui)
// Navigacija: → Kurso kūrimo, Kurso redagavimo, Kurso užsiėmimų sąrašo, Kurso statistikos langai
// Rolės hierarchinės, todėl dėstytojas mato ir kursus, į kuriuos pats užsiregistravo kaip studentas.

import { Link } from "react-router-dom";
import { BarChart3, BookOpen, Pencil, Plus } from "lucide-react";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDuomenys } from "@/lib/naudok";
import { turiTeises, usePrisijungimas } from "@/lib/prisijungimas";
import { KursoBusena } from "./KursoKortele";

export function ManoKursuSarasoLangas() {
  return (
    <TikRolems min="Studentas">
      <ManoKursai />
    </TikRolems>
  );
}

function ManoKursai() {
  const { role } = usePrisijungimas();
  const { duomenys, klaida } = useDuomenys<{ sukurti: any[]; uzsiregistruota: any[] }>("/mano-kursai");
  const yraDestytojas = turiTeises(role, "Dėstytojas");

  if (!duomenys) return <Kraunama klaida={klaida} />;

  return (
    <Page
      langas="Mano kursų sąrašo langas"
      title="Mano kursai"
      actions={yraDestytojas && <Button asChild><Link to="/mano-kursai/naujas"><Plus /> Sukurti kursą</Link></Button>}
    >
      {yraDestytojas && (
        <Card>
          <CardHeader><CardTitle className="text-base">Mano sukurti kursai</CardTitle></CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kursas</TableHead>
                <TableHead>Būsena</TableHead>
                <TableHead>Dalyviai</TableHead>
                <TableHead className="text-right">Veiksmai</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {duomenys.sukurti.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">Kursų dar nėra.</TableCell></TableRow>}
              {duomenys.sukurti.map((k) => (
                <TableRow key={k.id_kursas}>
                  <TableCell className="font-medium"><Link to={`/kursai/${k.id_kursas}`} className="hover:underline">{k.pavadinimas}</Link></TableCell>
                  <TableCell><KursoBusena busena={k.busenosPavadinimas} /></TableCell>
                  <TableCell>{k.dalyviuSkaicius}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" asChild><Link to={`/kursai/${k.id_kursas}/uzsiemimai`}><BookOpen /> Užsiėmimai</Link></Button>
                      <Button size="sm" variant="outline" asChild><Link to={`/mano-kursai/${k.id_kursas}/redaguoti`}><Pencil /> Redaguoti</Link></Button>
                      <Button size="sm" variant="outline" asChild><Link to={`/mano-kursai/${k.id_kursas}/statistika`}><BarChart3 /> Statistika</Link></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Kursai, į kuriuos užsiregistravau</CardTitle></CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kursas</TableHead>
              <TableHead>Baigtumas</TableHead>
              <TableHead>Registracija</TableHead>
              <TableHead className="text-right">Veiksmai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {duomenys.uzsiregistruota.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">Dar neužsiregistravote į kursus.</TableCell></TableRow>}
            {duomenys.uzsiregistruota.map((k) => (
              <TableRow key={k.id_kursas}>
                <TableCell className="font-medium"><Link to={`/kursai/${k.id_kursas}`} className="hover:underline">{k.pavadinimas}</Link></TableCell>
                <TableCell>
                  <div className="flex w-40 items-center gap-2"><Progress value={k.baigtumo_procentas} /><span className="text-xs">{k.baigtumo_procentas} %</span></div>
                </TableCell>
                <TableCell>{k.registracija}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" asChild><Link to={`/kursai/${k.id_kursas}/uzsiemimai`}><BookOpen /> Užsiėmimai</Link></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </Page>
  );
}
