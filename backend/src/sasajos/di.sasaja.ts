// DI sąsaja – išorinė sistema „Dirbtinis intelektas“ (Google Gemini API).
// Siunčia užklausą ir grąžina balą bei komentarą. Jei DI nepasiekiamas
// (nėra rakto, tinklo klaida ar netinkamas atsakymas) – metama klaida
// DiNepasiekiamas, o valdiklis pasirenka atsarginį vertinimo būdą.
import { Injectable, Logger } from '@nestjs/common';

export class DiNepasiekiamas extends Error {}

export interface DiVertinimas {
  balas: number;
  komentaras: string;
}

@Injectable()
export class DiSasaja {
  private logger = new Logger('DI sąsaja');

  async ivertinti(uzduotis: string, pavyzdys: string, atsakymas: string, maksimalusBalas: number): Promise<DiVertinimas> {
    const raktas = process.env.GEMINI_API_KEY;
    if (!raktas) throw new DiNepasiekiamas('Nenurodytas GEMINI_API_KEY');

    const uzklausa =
      `Tu esi dėstytojo asistentas. Įvertink studento atsakymą balu nuo 0 iki ${maksimalusBalas}.\n` +
      `Užduotis: ${uzduotis}\n` +
      `Pavyzdinis atsakymas arba vertinimo kriterijai: ${pavyzdys || '(nenurodyta)'}\n` +
      `Studento atsakymas: ${atsakymas}\n` +
      `Komentare konkrečiai nurodyk, už ką skirti ir už ką atimti taškai (iki 250 simbolių).\n` +
      `Atsakyk tik JSON formatu: {"balas": skaičius, "komentaras": "paaiškinimas lietuviškai"}`;

    const modelis = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const adresas = `https://generativelanguage.googleapis.com/v1beta/models/${modelis}:generateContent?key=${raktas}`;

    try {
      const atsakas = await fetch(adresas, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: uzklausa }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!atsakas.ok) throw new Error(`HTTP ${atsakas.status}`);

      const duomenys: any = await atsakas.json();
      const tekstas: string = duomenys.candidates[0].content.parts[0].text;
      const rezultatas = JSON.parse(tekstas);

      const balas = Math.max(0, Math.min(maksimalusBalas, Number(rezultatas.balas)));
      if (Number.isNaN(balas)) throw new Error('DI grąžino netinkamą balą');
      return { balas, komentaras: String(rezultatas.komentaras ?? '').slice(0, 250) };
    } catch (klaida) {
      this.logger.warn(`DI nepasiekiamas: ${(klaida as Error).message}`);
      throw new DiNepasiekiamas((klaida as Error).message);
    }
  }
}
