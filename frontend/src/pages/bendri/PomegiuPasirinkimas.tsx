// Pomėgių (kategorijų) pasirinkimas – naudojamas Registracijos ir Profilio redagavimo languose.
// Kategorijos gaunamos iš serverio (lentelė „kategorija“).

import { useDuomenys } from "@/lib/naudok";

interface Props {
  pasirinktos: number[];
  onChange: (naujos: number[]) => void;
}

export function PomegiuPasirinkimas({ pasirinktos, onChange }: Props) {
  const { duomenys: kategorijos } = useDuomenys<{ id_kategorija: number; pavadinimas: string }[]>("/kategorijos");

  function perjungti(id: number) {
    if (pasirinktos.includes(id)) onChange(pasirinktos.filter((k) => k !== id));
    else onChange([...pasirinktos, id]);
  }

  return (
    <div className="flex flex-wrap gap-2">
      {kategorijos?.map((k) => {
        const pazymeta = pasirinktos.includes(k.id_kategorija);
        const stilius = pazymeta ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent";
        return (
          <button key={k.id_kategorija} type="button" onClick={() => perjungti(k.id_kategorija)} className={`rounded-full border px-3 py-1 text-xs ${stilius}`}>
            {k.pavadinimas}
          </button>
        );
      })}
    </div>
  );
}
