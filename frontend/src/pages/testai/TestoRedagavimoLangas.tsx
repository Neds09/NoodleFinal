// Langas: Testo redagavimo langas
// Panaudojimo atvejis: Redaguoti testą
// Navigacija: išeinančių jungčių nėra

import { useNavigate, useParams } from "react-router-dom";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { api } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";
import { TestoForma } from "./TestoForma";

export function TestoRedagavimoLangas() {
  return (
    <TikRolems min="Dėstytojas">
      <Redagavimas />
    </TikRolems>
  );
}

function Redagavimas() {
  const { id, testId } = useParams();
  const navigate = useNavigate();
  const { duomenys: testas, klaida } = useDuomenys(`/testai/${testId}`);

  async function issaugoti(duomenys: unknown) {
    const atsakas = await api(`/testai/${testId}`, "PUT", duomenys);
    navigate(`/kursai/${id}/uzsiemimai`, { state: { pranesimas: atsakas.pranesimas } });
  }

  // Jei testą jau sprendė studentai, serveris redagavimo duomenų negrąžina (klaida rodoma užsiėmimų sąraše)
  if (!testas) return <Kraunama klaida={klaida} />;

  return (
    <Page langas="Testo redagavimo langas" title="Testo redagavimas" subtitle={testas.pavadinimas}>
      <TestoForma testas={testas} issaugoti={issaugoti} />
    </Page>
  );
}
