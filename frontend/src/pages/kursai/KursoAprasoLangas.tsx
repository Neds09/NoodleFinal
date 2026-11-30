// Langas: Kurso aprašo langas
// Panaudojimo atvejai: Peržiūrėti kursą, Rekomenduoti kursą, Patvirtinti kursą (administratoriui)
// Navigacija: → Kurso užsiėmimų sąrašo langas

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, Check, Undo2, UserPlus } from "lucide-react";
import { Kraunama, Page, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";
import { turiTeises, usePrisijungimas } from "@/lib/prisijungimas";
import { KursoBusena } from "./KursoKortele";

export function KursoAprasoLangas() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = usePrisijungimas();
  const { duomenys: kursas, klaida: krovimoKlaida, perkrauti } = useDuomenys(`/kursai/${id}`);
  const [klaida, setKlaida] = useState("");
  const [pranesimas, setPranesimas] = useState("");

  async function veiksmas(kelias: string, duomenys?: unknown) {
    setKlaida("");
    setPranesimas("");
    try {
      const atsakas = await api(kelias, "POST", duomenys);
      setPranesimas(atsakas.pranesimas);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  // PA „Patvirtinti kursą“: patvirtinus ar grąžinus taisyti grįžtama į laukiančių kursų sąrašą su pranešimu
  async function patvirtinimas(patvirtinti: boolean) {
    setKlaida("");
    try {
      const atsakas = await api(`/kursai/${id}/patvirtinimas`, "POST", { patvirtinti });
      navigate("/admin/laukiantys-kursai", { state: { pranesimas: atsakas.pranesimas } });
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  if (!kursas) return <Kraunama klaida={krovimoKlaida} />;

  // Kurso turinį mato užsiregistravęs studentas, kurso dėstytojas ir administratorius
  const galimaAtidaryti = kursas.uzsiregistraves || kursas.savininkas || role === "Administratorius";
  const laukiaPatvirtinimo = kursas.busenosPavadinimas === "Laukia patvirtinimo";

  return (
    <Page
      langas="Kurso aprašo langas"
      title={kursas.pavadinimas}
      subtitle={<>Dėstytojas: {role === "Svečias" ? kursas.destytojas : <Link to={`/naudotojai/${kursas.fk_destytojas}`} className="underline">{kursas.destytojas}</Link>}</>}
      actions={
        <>
          {turiTeises(role, "Studentas") && !kursas.uzsiregistraves && !kursas.savininkas && kursas.busenosPavadinimas === "Paskelbtas" && (
            <Button onClick={() => veiksmas(`/kursai/${id}/registracija`)}><UserPlus /> Registruotis į kursą</Button>
          )}
          {galimaAtidaryti && (
            <Button variant={kursas.uzsiregistraves ? "default" : "outline"} asChild>
              <Link to={`/kursai/${id}/uzsiemimai`}><BookOpen /> Užsiėmimai</Link>
            </Button>
          )}
        </>
      }
    >
      <Pranesimas klaida={klaida} sekme={pranesimas} />
      {role === "Svečias" && <Pranesimas sekme="Norėdami mokytis šiame kurse, prisijunkite ir užsiregistruokite." />}

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap gap-1.5">
              {kursas.kategorijos.map((k: any) => <Badge key={k.id_kategorija} variant="secondary">{k.pavadinimas}</Badge>)}
              <Badge variant="outline">{kursas.sudetingumas}</Badge>
              <KursoBusena busena={kursas.busenosPavadinimas} />
            </div>
            <CardTitle className="pt-2 text-base">Apie kursą</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>{kursas.aprasymas}</p>
            <p>
              <span className="text-muted-foreground">Reikalavimai (kursai, kuriuos reikia būti baigus): </span>
              {kursas.reikalavimai.length === 0 && "nėra"}
              {kursas.reikalavimai.map((r: any, i: number) => (
                <span key={r.id_kursas}>{i > 0 && ", "}<Link to={`/kursai/${r.id_kursas}`} className="underline">{r.pavadinimas}</Link></span>
              ))}
            </p>
            <p><span className="text-muted-foreground">Dalyvių: </span>{kursas.dalyviuSkaicius}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Užsiėmimai</CardTitle></CardHeader>
          <CardContent>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {kursas.uzsiemimai.map((u: any) => <li key={u.id_uzsiemimas}>{u.pavadinimas}</li>)}
            </ol>
          </CardContent>
        </Card>
      </div>

      {/* PA „Patvirtinti kursą“ – administratoriaus veiksmai */}
      {role === "Administratorius" && laukiaPatvirtinimo && (
        <Card className="max-w-2xl border-amber-300">
          <CardHeader><CardTitle className="text-base">Kurso patvirtinimas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Button onClick={() => patvirtinimas(true)}>
                <Check /> Patvirtinti
              </Button>
              <Button variant="outline" onClick={() => patvirtinimas(false)}>
                <Undo2 /> Grąžinti taisyti
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </Page>
  );
}
