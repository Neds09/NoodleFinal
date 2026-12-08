// Langas: Pažangos langas
// Panaudojimo atvejis: Peržiūrėti pažangą (baigtų užsiėmimų procentas, įvertinimai, praleistas laikas, XP)
// Navigacija: išeinančių jungčių nėra

import { useState } from "react";
import { Award } from "lucide-react";
import { Field, Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDuomenys } from "@/lib/naudok";
import { ProcentuEilute, Rodiklis } from "./Rodiklis";

export function PazangosLangas() {
  return (
    <TikRolems min="Studentas">
      <Pazanga />
    </TikRolems>
  );
}

function Pazanga() {
  const { duomenys, klaida } = useDuomenys("/pazanga");
  const [kursoNr, setKursoNr] = useState(0);

  if (!duomenys) return <Kraunama klaida={klaida} />;
  if (duomenys.kursai.length === 0) {
    return <Page langas="Pažangos langas" title="Mano pažanga"><Pranesimas sekme="Užsiregistruokite į kursą, kad matytumėte pažangą." /></Page>;
  }
  const k = duomenys.kursai[kursoNr];
  const testai = k.testai.filter((t: any) => t.balas !== null);

  return (
    <Page langas="Pažangos langas" title="Mano pažanga">
      <div className="max-w-sm">
        <Field label="Kursas">
          <Select value={kursoNr} onChange={(e) => setKursoNr(Number(e.target.value))}>
            {duomenys.kursai.map((kursas: any, i: number) => <option key={kursas.id_kursas} value={i}>{kursas.pavadinimas}</option>)}
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Rodiklis pavadinimas="Baigta užsiėmimų" reiksme={`${k.baigtumoProcentas} %`} paaiskinimas={`${k.baigtaUzsiemimu} iš ${k.uzsiemimuSuDarbais} užsiėmimų su testais ar užduotimis`} />
        <Rodiklis pavadinimas="Darbų vidurkis" reiksme={k.vidurkisProc !== null ? `${k.vidurkisProc} %` : "–"} />
        <Rodiklis pavadinimas="Praleistas laikas" reiksme={`${k.praleistaMinuciu} min.`} paaiskinimas="sprendžiant testus" />
        <Rodiklis pavadinimas="XP" reiksme={`${k.kursoXp} šiame kurse`} paaiskinimas={`iš viso: ${duomenys.pazangos_taskai} XP`} />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Baigtumas</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ProcentuEilute pavadinimas="Baigti užsiėmimai" procentai={k.baigtumoProcentas} />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {k.uzsiemimai.filter((u: any) => u.turiDarbu).map((u: any) => (
              <Badge key={u.id_uzsiemimas} variant={u.baigtas ? "success" : "outline"}>{u.baigtas ? "✓ " : ""}{u.pavadinimas}</Badge>
            ))}
          </div>
          {testai.length > 0 && (
            <ProcentuEilute pavadinimas="Testų rezultatų vidurkis"
              procentai={Math.round(testai.reduce((s: number, t: any) => s + (t.balas / t.maksimalus) * 100, 0) / testai.length)} />
          )}
        </CardContent>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Darbas</TableHead>
              <TableHead>Tipas</TableHead>
              <TableHead className="text-right">Rezultatas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {k.testai.map((t: any) => (
              <TableRow key={`t${t.id_testas}`}>
                <TableCell>{t.pavadinimas}</TableCell><TableCell>Testas</TableCell>
                <TableCell className="text-right">
                  {t.balas !== null ? `${t.balas} / ${t.maksimalus}` : "neatliktas"}{t.laukiaVertinimo ? " (laukia dėstytojo vertinimo)" : ""}
                </TableCell>
              </TableRow>
            ))}
            {k.uzduotys.map((u: any) => (
              <TableRow key={`u${u.id_uzduotis}`}>
                <TableCell>{u.pavadinimas}</TableCell><TableCell>Užduotis</TableCell>
                <TableCell className="text-right">
                  {u.ivertinimas !== null ? `${u.ivertinimas} / ${u.maksimalus}` : u.busena ?? "nepateikta"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {duomenys.apdovanojimai.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Gauti apdovanojimai</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-3 text-sm">
            {duomenys.apdovanojimai.map((a: any) => (
              <span key={a.id_gautas_apdovanojimas} className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-amber-900">
                <Award className="h-4 w-4" /> {a.apdovanojimas.pavadinimas}
              </span>
            ))}
          </CardContent>
        </Card>
      )}
    </Page>
  );
}
