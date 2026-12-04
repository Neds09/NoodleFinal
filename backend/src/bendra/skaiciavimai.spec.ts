// Jest vienetų testai sistemos skaičiavimo taisyklėms (npm test)
import { arVeluoja, reikalavimuId } from './skaiciavimai';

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
