// Langas: Apdovanojimų valdymo langas
// Panaudojimo atvejis: Skirti apdovanojimus
// Navigacija: išeinančių jungčių nėra

import { useState } from "react";
import { Award, Play, Plus, Sparkles, Trash2 } from "lucide-react";
import { Field, Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, data } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function ApdovanojimuValdymoLangas() {
  return (
    <TikRolems min="Administratorius">
      <Apdovanojimai />
    </TikRolems>
  );
}

// Kriterijaus kodas „BAIGTUMAS:100“ paverčiamas suprantamu tekstu
function kriterijausTekstas(kriterijus: string, kriterijai: any[]) {
  const [kodas, riba] = kriterijus.split(":");
  const aprasas = kriterijai.find((k) => k.kodas === kodas)?.aprasymas ?? kodas;
  return `${aprasas} ${riba}`;
}

function Apdovanojimai() {
  const { duomenys, klaida: krovimoKlaida, perkrauti } = useDuomenys("/apdovanojimai");
  const [skirta, setSkirta] = useState<any[] | null>(null);
  const [klaida, setKlaida] = useState("");

  // Naujo apdovanojimo forma
  const [pavadinimas, setPavadinimas] = useState("");
  const [kodas, setKodas] = useState("BAIGTUMAS");
  const [riba, setRiba] = useState(100);
  const [taskai, setTaskai] = useState(100);
  const [kursas, setKursas] = useState("");

  async function skirti() {
    setKlaida("");
    try {
      const atsakas = await api("/apdovanojimai/skyrimas", "POST");
      setSkirta(atsakas.skirta);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function sukurti() {
    setKlaida("");
    try {
      await api("/apdovanojimai", "POST", {
        pavadinimas, kriterijus: `${kodas}:${riba}`, suteikiami_taskai: taskai, fk_kursas: Number(kursas || duomenys.kursai[0].id_kursas),
      });
      setPavadinimas("");
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function salinti(id: number) {
    await api(`/apdovanojimai/${id}`, "DELETE");
    perkrauti();
  }

  if (!duomenys) return <Kraunama klaida={krovimoKlaida} />;

  return (
    <Page
      langas="Apdovanojimų valdymo langas"
      title="Apdovanojimai"
      actions={<Button onClick={skirti}><Play /> Paleisti apdovanojimų skyrimą</Button>}
    >
      <Pranesimas klaida={klaida} />
      {skirta && (
        <Alert variant="success">
          <AlertDescription>
            <div className="mb-2 flex items-center gap-1.5 font-medium"><Sparkles className="h-4 w-4" /> Suteikta naujų apdovanojimų: {skirta.length}</div>
            <ul className="list-inside list-disc">
              {skirta.map((s, i) => <li key={i}>{s.studentas} – „{s.apdovanojimas}“ (+{s.taskai} XP)</li>)}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Apdovanojimas</TableHead>
              <TableHead>Kursas</TableHead>
              <TableHead>Kriterijus</TableHead>
              <TableHead>XP</TableHead>
              <TableHead>Gavo</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {duomenys.apdovanojimai.map((a: any) => (
              <TableRow key={a.id_apdovanojimas}>
                <TableCell className="font-medium"><Award className="mr-1.5 inline h-4 w-4 text-primary" />{a.pavadinimas}</TableCell>
                <TableCell>{a.kursas}</TableCell>
                <TableCell>{kriterijausTekstas(a.kriterijus, duomenys.kriterijai)}</TableCell>
                <TableCell>+{a.suteikiami_taskai}</TableCell>
                <TableCell>{a.gavusiuSkaicius}</TableCell>
                <TableCell className="text-right"><Button size="icon" variant="ghost" onClick={() => salinti(a.id_apdovanojimas)}><Trash2 /></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Naujas apdovanojimas</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Field label="Pavadinimas"><Input value={pavadinimas} onChange={(e) => setPavadinimas(e.target.value)} /></Field>
            <Field label="Kursas">
              <Select value={kursas} onChange={(e) => setKursas(e.target.value)}>
                {duomenys.kursai.map((k: any) => <option key={k.id_kursas} value={k.id_kursas}>{k.pavadinimas}</option>)}
              </Select>
            </Field>
            <Field label="Kriterijus">
              <Select value={kodas} onChange={(e) => setKodas(e.target.value)}>
                {duomenys.kriterijai.map((k: any) => <option key={k.kodas} value={k.kodas}>{k.aprasymas}</option>)}
              </Select>
            </Field>
            <Field label="Riba"><Input type="number" min={0} value={riba} onChange={(e) => setRiba(Number(e.target.value))} /></Field>
            <Field label="Suteikiami XP"><Input type="number" min={1} value={taskai} onChange={(e) => setTaskai(Number(e.target.value))} /></Field>
            <div className="flex items-end"><Button onClick={sukurti}><Plus /> Sukurti</Button></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Paskutiniai suteikti</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm">
            {duomenys.paskutiniaiGauti.map((g: any, i: number) => (
              <div key={i}>{g.studentas} – „{g.apdovanojimas}“ <span className="text-muted-foreground">({data(g.data)})</span></div>
            ))}
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}
