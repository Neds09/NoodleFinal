// Langas: Kurso statistikos langas
// Panaudojimo atvejis: Peržiūrėti kurso statistiką (registracijos, baigimo vidurkis, sunkiausi užsiėmimai, užduotys ir klausimai)
// Navigacija: išeinančių jungčių nėra

import { useParams } from "react-router-dom";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDuomenys } from "@/lib/naudok";
import { ProcentuEilute, Rodiklis } from "./Rodiklis";

export function KursoStatistikosLangas() {
  return (
    <TikRolems min="Dėstytojas">
      <Statistika />
    </TikRolems>
  );
}

function Statistika() {
  const { id } = useParams();
  const { duomenys: s, klaida } = useDuomenys(`/kursai/${id}/statistika`);
  if (!s) return <Kraunama klaida={klaida} />;

  return (
    <Page langas="Kurso statistikos langas" title={`Statistika: ${s.kursas.pavadinimas}`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Rodiklis pavadinimas="Registracijų" reiksme={String(s.registracijos.viso)} paaiskinimas={`aktyvių: ${s.registracijos.aktyvios}`} />
        <Rodiklis pavadinimas="Baigė kursą" reiksme={String(s.registracijos.baigusiu)} />
        <Rodiklis pavadinimas="Vidutinis baigtumas" reiksme={`${s.registracijos.vidutinisBaigtumas} %`} />
        <Rodiklis pavadinimas="Testų / užduočių" reiksme={`${s.testai.length} / ${s.uzduotys.length}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Sunkiausi užsiėmimai</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {s.sunkiausiUzsiemimai.length === 0 && <p className="text-muted-foreground">Dar nėra duomenų.</p>}
            {s.sunkiausiUzsiemimai.map((u: any, i: number) => <ProcentuEilute key={i} pavadinimas={`${u.pavadinimas} (baigė)`} procentai={u.baigusiuProc} />)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Sunkiausi testų klausimai</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {s.sunkiausiKlausimai.length === 0 && <p className="text-muted-foreground">Dar nėra atsakymų.</p>}
            {s.sunkiausiKlausimai.map((k: any, i: number) => (
              <ProcentuEilute key={i} pavadinimas={`${k.klausimas} (${k.testas})`} procentai={k.vidurkisProc} />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Sunkiausios užduotys</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {s.sunkiausiosUzduotys.length === 0 && <p className="text-muted-foreground">Dar nėra įvertintų sprendimų.</p>}
            {s.sunkiausiosUzduotys.map((u: any, i: number) => <ProcentuEilute key={i} pavadinimas={u.pavadinimas} procentai={u.vidurkisProc} />)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Testas</TableHead>
              <TableHead>Sprendė studentų</TableHead>
              <TableHead>Bandymų</TableHead>
              <TableHead className="text-right">Vidurkis</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {s.testai.map((t: any, i: number) => (
              <TableRow key={i}>
                <TableCell>{t.pavadinimas}</TableCell><TableCell>{t.sprendusiuStudentu}</TableCell><TableCell>{t.bandymu}</TableCell>
                <TableCell className="text-right">{t.vidurkisProc !== null ? `${t.vidurkisProc} %` : "–"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Užduotis</TableHead>
              <TableHead>Pateikta</TableHead>
              <TableHead>Įvertinta</TableHead>
              <TableHead className="text-right">Vidurkis</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {s.uzduotys.map((u: any, i: number) => (
              <TableRow key={i}>
                <TableCell>{u.pavadinimas}</TableCell><TableCell>{u.pateikta}</TableCell><TableCell>{u.ivertinta}</TableCell>
                <TableCell className="text-right">{u.vidurkisProc !== null ? `${u.vidurkisProc} %` : "–"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </Page>
  );
}
