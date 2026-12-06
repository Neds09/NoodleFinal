// Jest vienetų testai sistemos skaičiavimo taisyklėms (npm test)
import { arVeluoja, ivertintiUzdaraji, reikalavimuId } from './skaiciavimai';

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

describe('Kurso reikalavimai', () => {
  it('reikalaujamų kursų id iš teksto', () => {
    expect(reikalavimuId('1, 4')).toEqual([1, 4]);
    expect(reikalavimuId(null)).toEqual([]);
    expect(reikalavimuId('Nėra')).toEqual([]);
  });
});
