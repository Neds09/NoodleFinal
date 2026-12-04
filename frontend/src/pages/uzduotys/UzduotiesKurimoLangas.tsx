// Langas: Užduoties kūrimo langas
// Panaudojimo atvejis: Sukurti užduotį
// Navigacija: išeinančių jungčių nėra (išsaugojus grįžtama į Kurso užsiėmimų sąrašą)

import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Page, TikRolems } from "@/components/Layout";
import { api } from "@/lib/api";
import { UzduotiesForma, type UzduotiesDuomenys } from "./UzduotiesForma";

export function UzduotiesKurimoLangas() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  async function sukurti(duomenys: UzduotiesDuomenys) {
    const atsakas = await api(`/uzsiemimai/${params.get("uzsiemimas")}/uzduotys`, "POST", duomenys);
    navigate(`/kursai/${id}/uzsiemimai`, { state: { pranesimas: atsakas.pranesimas } });
  }

  return (
    <Page langas="Užduoties kūrimo langas" title="Nauja užduotis">
      <TikRolems min="Dėstytojas">
        <UzduotiesForma issaugoti={sukurti} />
      </TikRolems>
    </Page>
  );
}
