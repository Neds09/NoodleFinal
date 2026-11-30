// Prisijungimo ir teisių tikrinimas.
// Rolės hierarchinės, kaip panaudojimo atvejų diagramoje (aktorių apibendrinimas):
//   Svečias ← Studentas ← Dėstytojas ← Administratorius.
// Prie valdiklio metodo rašoma @Role('Studentas') – tada metodą gali kviesti studentas
// ir visi aukštesnės rolės naudotojai (dėstytojas, administratorius). Metodai be @Role
// pasiekiami ir svečiui.
import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

export type RoleTipas = 'Studentas' | 'Dėstytojas' | 'Administratorius';

const LYGIAI: Record<RoleTipas, number> = { Studentas: 1, Dėstytojas: 2, Administratorius: 3 };

export interface PrisijungesNaudotojas {
  id: number;
  role: RoleTipas;
  vardas: string;
  jti?: string; // rakto (sesijos) identifikatorius
}

// Ar naudotojo rolė yra ne žemesnė nei nurodyta
export function turiTeises(naudotojas: PrisijungesNaudotojas | undefined, minimali: RoleTipas): boolean {
  return !!naudotojas && LYGIAI[naudotojas.role] >= LYGIAI[minimali];
}

export const Role = (minimali: RoleTipas) => SetMetadata('role', minimali);

// Leidžia valdiklio metode rašyti: @Naudotojas() naudotojas: PrisijungesNaudotojas
export const Naudotojas = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest().naudotojas;
});

// Atsijungus panaikintos sesijos (rakto jti -> galiojimo pabaiga)
const panaikintosSesijos = new Map<string, number>();

// Pašalintų naudotojų ID – jų dar galiojantys raktai nebepriimami
const pasalintiNaudotojai = new Set<number>();
export function panaikintiNaudotojoSesijas(id: number) {
  pasalintiNaudotojai.add(id);
}

export function panaikintiSesija(naudotojas: PrisijungesNaudotojas & { exp?: number }) {
  if (naudotojas.jti) panaikintosSesijos.set(naudotojas.jti, (naudotojas.exp ?? 0) * 1000);
  // Pasenusius įrašus išvalome, kad sąrašas neaugtų
  for (const [jti, iki] of panaikintosSesijos) if (iki < Date.now()) panaikintosSesijos.delete(jti);
}

@Injectable()
export class TeisiuSargas implements CanActivate {
  constructor(private reflector: Reflector, private jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const uzklausa = context.switchToHttp().getRequest();

    // 1. Jei atsiųstas raktas – nustatome, kas prisijungęs (panaikintos sesijos neįskaitomos)
    const antraste: string = uzklausa.headers['authorization'] ?? '';
    if (antraste.startsWith('Bearer ')) {
      try {
        const turinys = this.jwt.verify(antraste.slice(7));
        uzklausa.naudotojas = panaikintosSesijos.has(turinys.jti) || pasalintiNaudotojai.has(turinys.id) ? undefined : turinys;
      } catch {
        uzklausa.naudotojas = undefined;
      }
    }

    // 2. Tikriname, ar metodui reikia tam tikros rolės
    const minimali = this.reflector.get<RoleTipas>('role', context.getHandler());
    if (!minimali) return true;
    if (!uzklausa.naudotojas) throw new UnauthorizedException('Reikia prisijungti');
    if (!turiTeises(uzklausa.naudotojas, minimali)) throw new ForbiddenException('Neturite teisių atlikti šio veiksmo');
    return true;
  }
}
