// Duomenų gavimas iš serverio lange: const { duomenys, klaida, perkrauti } = useDuomenys("/kursai")
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

export function useDuomenys<T = any>(kelias: string | null) {
  const [duomenys, setDuomenys] = useState<T | null>(null);
  const [klaida, setKlaida] = useState("");

  const perkrauti = useCallback(() => {
    if (!kelias) return;
    setKlaida("");
    api<T>(kelias)
      .then(setDuomenys)
      .catch((e: Error) => setKlaida(e.message));
  }, [kelias]);

  useEffect(perkrauti, [perkrauti]);

  return { duomenys, klaida, perkrauti, setDuomenys };
}
