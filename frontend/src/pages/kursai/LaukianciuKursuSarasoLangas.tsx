// Langas: Laukiančių kursų sąrašo langas
// Panaudojimo atvejis: Patvirtinti kursą
// Navigacija: → Kurso aprašo langas

import { Link } from "react-router-dom";
import { Eye } from "lucide-react";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDuomenys } from "@/lib/naudok";

export function LaukianciuKursuSarasoLangas() {
  return (
    <TikRolems min="Administratorius">
      <Laukiantys />
    </TikRolems>
  );
}

function Laukiantys() {
  const { duomenys: kursai, klaida } = useDuomenys<any[]>("/laukiantys-kursai");
  if (!kursai) return <Kraunama klaida={klaida} />;

  return (
    <Page langas="Laukiančių kursų sąrašo langas" title="Kursai, laukiantys patvirtinimo" subtitle={`Laukia: ${kursai.length}`}>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kursas</TableHead>
              <TableHead>Dėstytojas</TableHead>
              <TableHead>Sudėtingumas</TableHead>
              <TableHead className="text-right">Veiksmai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kursai.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">Laukiančių kursų nėra.</TableCell></TableRow>}
            {kursai.map((k) => (
              <TableRow key={k.id_kursas}>
                <TableCell className="font-medium">{k.pavadinimas}</TableCell>
                <TableCell>{k.destytojas}</TableCell>
                <TableCell>{k.sudetingumas}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" asChild><Link to={`/kursai/${k.id_kursas}`}><Eye /> Peržiūrėti</Link></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </Page>
  );
}
