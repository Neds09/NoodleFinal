// Langas: Sertifikato tikrinimo langas
// Panaudojimo atvejis: Patikrinti sertifikatą (kodu arba QR nuoroda; pasiekiamas ir svečiui)
// Navigacija: išeinančių jungčių nėra

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { Field, Page, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { api, data } from "@/lib/api";

export function SertifikatoTikrinimoLangas() {
  // Atidarius QR nuorodą (…/#/sertifikatas?kodas=…) kodas užpildomas ir tikrinamas automatiškai
  const [params] = useSearchParams();
  const [kodas, setKodas] = useState(params.get("kodas") ?? "");
  const [sertifikatas, setSertifikatas] = useState<any>(null);
  const [klaida, setKlaida] = useState("");

  useEffect(() => {
    const qrKodas = params.get("kodas");
    if (qrKodas) {
      setKodas(qrKodas);
      tikrinti(qrKodas);
    }
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  async function tikrinti(tikrinamas = kodas) {
    setKlaida("");
    setSertifikatas(null);
    try {
      setSertifikatas(await api(`/sertifikatai/${encodeURIComponent(tikrinamas.trim())}`));
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  return (
    <Page langas="Sertifikato tikrinimo langas" title="Sertifikato tikrinimas" subtitle="Įveskite sertifikate nurodytą unikalų kodą.">
      <Card className="max-w-lg">
        <CardContent className="space-y-4 pt-5">
          <Field label="Sertifikato kodas" hint="Pvz. NDL-2026-0042">
            <div className="flex gap-2">
              <Input id="kodas" value={kodas} onChange={(e) => setKodas(e.target.value)} placeholder="NDL-..." />
              <Button onClick={() => tikrinti()} disabled={!kodas.trim()}><Search /> Tikrinti</Button>
            </div>
          </Field>
          <Pranesimas klaida={klaida} />
        </CardContent>
      </Card>

      {sertifikatas && (
        <Card className="max-w-lg border-emerald-300">
          <CardHeader>
            <Badge variant="success" className="w-fit">Sertifikatas galioja</Badge>
            <CardTitle className="pt-2">{sertifikatas.kursas}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div><span className="text-muted-foreground">Savininkas: </span>{sertifikatas.savininkas}</div>
            <div><span className="text-muted-foreground">Išdavimo data: </span>{data(sertifikatas.isdavimo_data)}</div>
            <div><span className="text-muted-foreground">Galutinis pažymys: </span><b>{sertifikatas.galutinis_pazymys}</b></div>
            <div><span className="text-muted-foreground">Kodas: </span><span className="font-mono">{sertifikatas.unikalus_kodas}</span></div>
          </CardContent>
        </Card>
      )}
    </Page>
  );
}
