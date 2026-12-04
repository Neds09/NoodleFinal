// Langas: Užduoties redagavimo langas
// Panaudojimo atvejis: Redaguoti užduotį
// Navigacija: išeinančių jungčių nėra

import { useNavigate, useParams } from "react-router-dom";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { api } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";
import { UzduotiesForma, type UzduotiesDuomenys } from "./UzduotiesForma";

export function UzduotiesRedagavimoLangas() {
  return (
    <TikRolems min="Dėstytojas">
      <Redagavimas />
    </TikRolems>
  );
}

function Redagavimas() {
  const { id, taskId } = useParams();
  const navigate = useNavigate();
  const { duomenys: uzduotis, klaida } = useDuomenys(`/uzduotys/${taskId}`);

  async function issaugoti(duomenys: UzduotiesDuomenys) {
    const atsakas = await api(`/uzduotys/${taskId}`, "PUT", duomenys);
    navigate(`/kursai/${id}/uzsiemimai`, { state: { pranesimas: atsakas.pranesimas } });
  }

  if (!uzduotis) return <Kraunama klaida={klaida} />;

  return (
    <Page
      langas="Užduoties redagavimo langas"
      title="Užduoties redagavimas"
      subtitle={uzduotis.sprendimuSkaicius > 0 ? `Pateikta sprendimų: ${uzduotis.sprendimuSkaicius}. Pakeitus terminą jų būsenos bus perskaičiuotos.` : undefined}
    >
      <UzduotiesForma uzduotis={uzduotis} issaugoti={issaugoti} />
    </Page>
  );
}
