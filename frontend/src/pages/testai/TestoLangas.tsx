// Langas: Testo langas (testo sprendimas)
// Panaudojimo atvejis: Spręsti testą
// Navigacija: → Testo rezultatų langas (pateikus atsakymus)

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Clock, Send } from "lucide-react";
import { Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";

// Vieno klausimo atsakymas: pasirinkti variantai (uždarajam) arba tekstas (atvirajam)
interface Atsakymas {
  variantai: number[];
  tekstas: string;
}

export function TestoLangas() {
  return (
    <TikRolems min="Studentas">
      <Sprendimas />
    </TikRolems>
  );
}

function Sprendimas() {
  const { id, testId } = useParams();
  const navigate = useNavigate();
  const [bandymas, setBandymas] = useState<any>(null);
  const [klaida, setKlaida] = useState("");
  const [likoSekundziu, setLikoSekundziu] = useState(0);
  const [atsakymai, setAtsakymai] = useState<Record<number, Atsakymas>>({});
  const [pateikiama, setPateikiama] = useState(false);
  const [laikasBaigesi, setLaikasBaigesi] = useState(false);
  const pradeta = useRef(false);

  // Atidarius langą sukuriamas (arba tęsiamas) testo bandymas
  useEffect(() => {
    if (pradeta.current) return;
    pradeta.current = true;
    api(`/testai/${testId}/bandymai`, "POST")
      .then((b) => {
        setBandymas(b);
        setLikoSekundziu(b.likoSekundziu);
      })
      .catch((e: Error) => setKlaida(e.message));
  }, [testId]);

  // Laikmatis: kas sekundę sumažina likusį laiką
  useEffect(() => {
    if (!bandymas) return;
    const laikmatis = setInterval(() => setLikoSekundziu((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(laikmatis);
  }, [bandymas]);

  // Pasibaigus laikui klausimai užrakinami, o po 2 s serveriui išsiunčiami atsakymai (serveris patikrina laiko limitą,
  // nutraukia bandymą ir grąžina pranešimą, kad laikas baigėsi). Pauzė užtikrina, kad serverio laikrodis jau praėjęs limitą.
  useEffect(() => {
    if (!bandymas || likoSekundziu > 0 || pateikiama) return;
    setLaikasBaigesi(true);
    const laikas = setTimeout(() => pateikti(), 2000);
    return () => clearTimeout(laikas);
  }, [likoSekundziu, bandymas]); // eslint-disable-line react-hooks/exhaustive-deps

  function gautiAtsakyma(klausimoId: number): Atsakymas {
    return atsakymai[klausimoId] ?? { variantai: [], tekstas: "" };
  }

  function pasirinktiVarianta(klausimoId: number, variantoId: number, keliTeisingi: boolean) {
    const dabartinis = gautiAtsakyma(klausimoId);
    let variantai = [variantoId];
    if (keliTeisingi) {
      variantai = dabartinis.variantai.includes(variantoId)
        ? dabartinis.variantai.filter((v) => v !== variantoId)
        : [...dabartinis.variantai, variantoId];
    }
    setAtsakymai({ ...atsakymai, [klausimoId]: { ...dabartinis, variantai } });
  }

  function irasytiTeksta(klausimoId: number, tekstas: string) {
    setAtsakymai({ ...atsakymai, [klausimoId]: { ...gautiAtsakyma(klausimoId), tekstas } });
  }

  async function pateikti() {
    setPateikiama(true);
    setKlaida("");
    const sarasas = Object.entries(atsakymai).map(([klausimoId, a]) => ({ fk_klausimas: Number(klausimoId), ...a }));
    try {
      await api(`/bandymai/${bandymas.id_testo_bandymas}/pateikimas`, "POST", { atsakymai: sarasas });
      navigate(`/kursai/${id}/testai/${testId}/rezultatai`);
    } catch (e) {
      const pranesimas = (e as Error).message;
      setKlaida(pranesimas);
      // Pasibaigus laikui bandymas nutraukiamas – pakartotinai pateikti nebegalima
      if (pranesimas.includes("Laikas baigėsi")) setLaikasBaigesi(true);
      else setPateikiama(false);
    }
  }

  if (!bandymas) return <Kraunama klaida={klaida} />;

  const minutes = String(Math.floor(likoSekundziu / 60)).padStart(2, "0");
  const sekundes = String(likoSekundziu % 60).padStart(2, "0");
  const atsakyta = bandymas.klausimai.filter((k: any) => {
    const a = atsakymai[k.id_klausimas];
    return a && (a.variantai.length > 0 || a.tekstas.trim() !== "");
  }).length;

  return (
    <Page
      langas="Testo langas"
      title={bandymas.testas.pavadinimas}
      subtitle={`Bandymas Nr. ${bandymas.bandymoNr}. Atsakyta ${atsakyta} iš ${bandymas.klausimai.length}.`}
      showBack={false}
      actions={
        <Badge variant={likoSekundziu < 60 ? "destructive" : "secondary"} className="gap-1.5 px-3 py-1.5 text-sm">
          <Clock className="h-4 w-4" /> {minutes}:{sekundes}
        </Badge>
      }
    >
      <Progress value={(atsakyta / bandymas.klausimai.length) * 100} />

      <fieldset disabled={laikasBaigesi} className="space-y-4">
      {bandymas.klausimai.map((k: any, nr: number) => (
        <Card key={k.id_klausimas}>
          <CardHeader className="pb-3">
            <div className="flex justify-between gap-2">
              <CardTitle className="text-base">{nr + 1}. {k.tekstas}</CardTitle>
              <Badge variant="outline">{k.maksimalus_ivertinimas} t.</Badge>
            </div>
            {k.keliTeisingi && <p className="text-xs text-muted-foreground">Galimi keli teisingi atsakymai</p>}
          </CardHeader>
          <CardContent>
            {k.tipas === 1 ? (
              <div className="space-y-2">
                {k.variantai.map((v: any) => (
                  <label key={v.id_atsakymo_variantas} className="flex cursor-pointer items-center gap-2 rounded-md border p-2.5 text-sm hover:bg-accent">
                    <input
                      type={k.keliTeisingi ? "checkbox" : "radio"}
                      name={`klausimas-${k.id_klausimas}`}
                      checked={gautiAtsakyma(k.id_klausimas).variantai.includes(v.id_atsakymo_variantas)}
                      onChange={() => pasirinktiVarianta(k.id_klausimas, v.id_atsakymo_variantas, k.keliTeisingi)}
                    />
                    {v.tekstas}
                  </label>
                ))}
              </div>
            ) : (
              <Textarea placeholder="Jūsų atsakymas (iki 255 simbolių)..." maxLength={255}
                value={gautiAtsakyma(k.id_klausimas).tekstas} onChange={(e) => irasytiTeksta(k.id_klausimas, e.target.value)} />
            )}
          </CardContent>
        </Card>
      ))}
      </fieldset>

      <Pranesimas klaida={klaida} />
      {laikasBaigesi && !klaida && <Pranesimas klaida="Laikas baigėsi. Bandymas nutraukiamas..." />}
      {laikasBaigesi && klaida ? (
        <Button size="lg" variant="outline" asChild>
          <Link to={`/kursai/${id}/uzsiemimai`}>Grįžti į kurso užsiėmimus</Link>
        </Button>
      ) : (
        <Button size="lg" onClick={pateikti} disabled={pateikiama || laikasBaigesi}>
          <Send /> {pateikiama ? "Vertinama..." : "Pateikti atsakymus"}
        </Button>
      )}
    </Page>
  );
}
