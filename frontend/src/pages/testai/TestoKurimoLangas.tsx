// Langas: Testo kūrimo langas
// Panaudojimo atvejis: Sukurti testą
// Navigacija: išeinančių jungčių nėra (išsaugojus grįžtama į Kurso užsiėmimų sąrašą)

import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Page, TikRolems } from "@/components/Layout";
import { api } from "@/lib/api";
import { TestoForma } from "./TestoForma";

export function TestoKurimoLangas() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  async function sukurti(duomenys: unknown) {
    const atsakas = await api(`/uzsiemimai/${params.get("uzsiemimas")}/testai`, "POST", duomenys);
    navigate(`/kursai/${id}/uzsiemimai`, { state: { pranesimas: atsakas.pranesimas } });
  }

  return (
    <Page langas="Testo kūrimo langas" title="Naujas testas">
      <TikRolems min="Dėstytojas">
        <TestoForma issaugoti={sukurti} />
      </TikRolems>
    </Page>
  );
}
