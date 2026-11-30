// Jest vienetų testai sistemos skaičiavimo taisyklėms (npm test)
import { reikalavimuId } from './skaiciavimai';

describe('Kurso reikalavimai', () => {
  it('reikalaujamų kursų id iš teksto', () => {
    expect(reikalavimuId('1, 4')).toEqual([1, 4]);
    expect(reikalavimuId(null)).toEqual([]);
    expect(reikalavimuId('Nėra')).toEqual([]);
  });
});
