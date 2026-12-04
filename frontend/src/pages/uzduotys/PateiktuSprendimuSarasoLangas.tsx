// Langas: Pateiktų sprendimų sąrašo langas
// Panaudojimo atvejis: Įvertinti užduotį
// Navigacija: → Sprendimo vertinimo langas

import { Link, useParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { data } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function PateiktuSprendimuSarasoLangas() {
  return (
    <TikRolems min="Dėstytojas">
      <Sprendimai />
    </TikRolems>
  );
}

function busenosSpalva(busena: string) {
  if (busena === "Įvertinta") return "success";
  if (busena === "Vėluojama") return "destructive";
  return "warning";
}

function Sprendimai() {
  const { id, taskId } = useParams();
  const { duomenys, klaida } = useDuomenys(`/uzduotys/${taskId}/sprendimai`);
  if (!duomenys) return <Kraunama klaida={klaida} />;

  return (
    <Page
      langas="Pateiktų sprendimų sąrašo langas"
      title={`Sprendimai: ${duomenys.uzduotis.pavadinimas}`}
      subtitle={`Terminas ${data(duomenys.uzduotis.uzdarymo_data)} · pateikta ${duomenys.sprendimai.length}`}
    >
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Studentas</TableHead>
              <TableHead>Pateikta</TableHead>
              <TableHead>Būsena</TableHead>
              <TableHead>Įvertinimas</TableHead>
              <TableHead className="text-right">Veiksmai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {duomenys.sprendimai.length === 0 && <TableRow><TableCell colSpan={5} className="text-muted-foreground">Sprendimų dar nėra.</TableCell></TableRow>}
            {duomenys.sprendimai.map((s: any) => (
              <TableRow key={s.id_sprendimas}>
                <TableCell className="font-medium">{s.studentas}</TableCell>
                <TableCell>{data(s.pateikimo_data)}</TableCell>
                <TableCell><Badge variant={busenosSpalva(s.busena)}>{s.busena}</Badge></TableCell>
                <TableCell>{s.ivertinimas !== null ? `${s.ivertinimas} / ${duomenys.uzduotis.maksimalus_ivertinimas}` : "–"}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/kursai/${id}/uzduotys/${taskId}/sprendimai/${s.id_sprendimas}`}><Pencil /> {s.ivertinimas !== null ? "Keisti" : "Vertinti"}</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </Page>
  );
}
