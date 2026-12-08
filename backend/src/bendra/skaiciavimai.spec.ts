// Jest vienetų testai sistemos skaičiavimo taisyklėms (npm test)
import {
  arVeluoja, galutinisPazymys, ivertintiUzdaraji, reikalavimuId, rekomendacijosBalas, RIZIKOS_RIBA, rizikosBalas, testoXp,
} from './skaiciavimai';

describe('Uždarojo klausimo vertinimas', () => {
  it('vieno pasirinkimo: teisingas variantas – visi balai', () => {
    expect(ivertintiUzdaraji([2], [2], 3)).toBe(3);
  });
  it('vieno pasirinkimo: neteisingas variantas – 0', () => {
    expect(ivertintiUzdaraji([2], [1], 3)).toBe(0);
  });
  it('kelių pasirinkimų: reikia pažymėti visus teisingus, eiliškumas nesvarbus', () => {
    expect(ivertintiUzdaraji([1, 3], [3, 1], 2)).toBe(2);
    expect(ivertintiUzdaraji([1, 3], [1], 2)).toBe(0);
    expect(ivertintiUzdaraji([1, 3], [1, 2, 3], 2)).toBe(0);
  });
  it('nieko nepasirinkus – 0', () => {
    expect(ivertintiUzdaraji([1], [], 2)).toBe(0);
  });
});

describe('Sprendimo vėlavimas', () => {
  it('pateikta termino dieną – nevėluoja', () => {
    expect(arVeluoja(new Date('2026-12-10T22:00:00'), '2026-12-10')).toBe(false);
  });
  it('pateikta kitą dieną – vėluoja', () => {
    expect(arVeluoja(new Date('2026-12-11T00:30:00'), '2026-12-10')).toBe(true);
  });
});

describe('XP ir pažymiai', () => {
  it('testo XP proporcingas rezultatui (iki 10)', () => {
    expect(testoXp(6, 6)).toBe(10);
    expect(testoXp(3, 6)).toBe(5);
    expect(testoXp(null, 6)).toBe(0);
  });
  it('galutinis pažymys dešimtbalėje sistemoje', () => {
    expect(galutinisPazymys(97)).toBe(9.7);
    expect(galutinisPazymys(null)).toBe(0);
  });
});

describe('Kurso reikalavimai', () => {
  it('reikalaujamų kursų id iš teksto', () => {
    expect(reikalavimuId('1, 4')).toEqual([1, 4]);
    expect(reikalavimuId(null)).toEqual([]);
    expect(reikalavimuId('Nėra')).toEqual([]);
  });
});

describe('Rizikos balas', () => {
  it('aktyvus, laiku dirbantis studentas – žemiau ribos', () => {
    const { balas } = rizikosBalas({ neaktyvusDienu: 1, baigtumas: 60, tiketinasBaigtumas: 50, vidurkisProc: 85, praleistiTerminai: 0 });
    expect(balas).toBeLessThan(RIZIKOS_RIBA);
  });
  it('neaktyvus, atsiliekantis, praleidęs terminus – viršija ribą', () => {
    const r = rizikosBalas({ neaktyvusDienu: 18, baigtumas: 0, tiketinasBaigtumas: 60, vidurkisProc: 30, praleistiTerminai: 2 });
    expect(r.balas).toBeGreaterThanOrEqual(RIZIKOS_RIBA);
    expect(r.priezastys).toEqual(expect.arrayContaining(['neaktyvus 18 d.', 'praleisti terminai: 2']));
  });
  it('balas neviršija 100', () => {
    expect(rizikosBalas({ neaktyvusDienu: 100, baigtumas: 0, tiketinasBaigtumas: 100, vidurkisProc: 0, praleistiTerminai: 10 }).balas).toBe(100);
  });
});

describe('Rekomendacijos balas', () => {
  const bazinis = {
    kursoKategorijos: [1], kursoLygis: 2, pomegiai: [], baigtuKursuKategorijos: [], geruRezultatuKategorijos: [],
    auksciausiasBaigtasLygis: 0, panasiuStudentuSkaicius: 0, dalyviuSkaicius: 0,
  };
  it('pomėgiai didina balą labiau nei populiarumas', () => {
    const suPomegiu = rekomendacijosBalas({ ...bazinis, pomegiai: [1] }).balas;
    const populiarus = rekomendacijosBalas({ ...bazinis, dalyviuSkaicius: 20 }).balas;
    expect(suPomegiu).toBeGreaterThan(populiarus);
  });
  it('kitas sudėtingumo lygis po baigto kurso ir panašūs studentai pridedami prie priežasčių', () => {
    const r = rekomendacijosBalas({ ...bazinis, auksciausiasBaigtasLygis: 1, panasiuStudentuSkaicius: 2 });
    expect(r.priezastys).toEqual(expect.arrayContaining(['kitas sudėtingumo lygis', 'renkasi panašūs studentai (2)']));
  });
});
