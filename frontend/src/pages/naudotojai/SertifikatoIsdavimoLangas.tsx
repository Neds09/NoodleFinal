// Langas: Sertifikato išdavimo langas
// Panaudojimo atvejis: Išduoti sertifikatą (administratorius pasirenka studentą ir kursą; sistema patikrina
// kurso reikalavimus, sukuria sertifikatą, sugeneruoja PDF su QR kodu ir išsiunčia jį studentui)
// Navigacija: išeinančių jungčių nėra

import { useState } from "react";
import { Download, FileBadge } from "lucide-react";
import { Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, atsisiusti, data } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function SertifikatoIsdavimoLangas() {
  return (
    <TikRolems min="Administratorius">
      <Isdavimas />
    </TikRolems>
  );
}

function Isdavimas() {
  const { duomenys, klaida: krovimoKlaida, perkrauti } = useDuomenys("/sertifikatai/dalyviai");
  const [pranesimas, setPranesimas] = useState("");
  const [klaida, setKlaida] = useState("");

  async function isduoti(id_dalyvis: number) {
    setPranesimas("");
    setKlaida("");
    try {
      const atsakas = await api("/sertifikatai", "POST", { id_dalyvis });
      setPranesimas(`${atsakas.pranesimas}. Kodas: ${atsakas.unikalus_kodas}`);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  if (!duomenys) return <Kraunama klaida={krovimoKlaida} />;

  return (
    <Page langas="Sertifikato išdavimo langas" title="Sertifikatų išdavimas" subtitle="Pasirinkite studentą ir kursą. Sertifikatas išduodamas tik baigus visus kurso užsiėmimus.">
      <Pranesimas klaida={klaida} sekme={pranesimas} />

      <Card>
        <CardHeader><CardTitle className="text-base">Kursų dalyviai</CardTitle></CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Studentas</TableHead>
              <TableHead>Kursas</TableHead>
              <TableHead>Baigtumas</TableHead>
              <TableHead className="text-right">Veiksmas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {duomenys.dalyviai.map((d: any) => (
              <TableRow key={d.id_dalyvis}>
                <TableCell className="font-medium">{d.studentas}</TableCell>
                <TableCell>{d.kursas}</TableCell>
                <TableCell>
                  <div className="flex w-36 items-center gap-2"><Progress value={d.baigtumo_procentas} /><span className="text-xs">{d.baigtumo_procentas} %</span></div>
                </TableCell>
                <TableCell className="text-right">
                  {d.turiSertifikata ? <Badge variant="success">Išduotas</Badge> : (
                    <Button size="sm" variant={d.baigtumo_procentas >= 100 ? "default" : "outline"} onClick={() => isduoti(d.id_dalyvis)}><FileBadge /> Išduoti</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Išduoti sertifikatai</CardTitle></CardHeader>
        <Table>
          <TableBody>
            {duomenys.isduoti.map((s: any) => (
              <TableRow key={s.unikalus_kodas}>
                <TableCell className="font-mono">{s.unikalus_kodas}</TableCell>
                <TableCell>{s.studentas}</TableCell>
                <TableCell className="text-muted-foreground">{s.kursas}, {data(s.isdavimo_data)}, pažymys {s.galutinis_pazymys}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => atsisiusti(`/sertifikatai/${s.unikalus_kodas}/pdf`, `sertifikatas-${s.unikalus_kodas}.pdf`)}><Download /> PDF</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </Page>
  );
}
