// Programos modulis: čia surenkami visi modeliai, valdikliai ir sąsajos (MVC)
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TeisiuSargas } from './bendra/teises';
import { VISI_MODELIAI } from './modeliai';
import { DiSasaja } from './sasajos/di.sasaja';
import { ElPastoSasaja } from './sasajos/el-pasto.sasaja';
import { ApdovanojimuValdiklis } from './valdikliai/apdovanojimu.valdiklis';
import { AutentifikacijosValdiklis } from './valdikliai/autentifikacijos.valdiklis';
import { DiVertinimoValdiklis } from './valdikliai/di-vertinimo.valdiklis';
import { KursuValdiklis } from './valdikliai/kursu.valdiklis';
import { PazangosValdiklis } from './valdikliai/pazangos.valdiklis';
import { ProfiliuValdiklis } from './valdikliai/profiliu.valdiklis';
import { RekomendacijuValdiklis } from './valdikliai/rekomendaciju.valdiklis';
import { RizikosVertinimoValdiklis } from './valdikliai/rizikos-vertinimo.valdiklis';
import { SertifikatuValdiklis } from './valdikliai/sertifikatu.valdiklis';
import { StatistikosValdiklis } from './valdikliai/statistikos.valdiklis';
import { TestuValdiklis } from './valdikliai/testu.valdiklis';
import { UzduociuValdiklis } from './valdikliai/uzduociu.valdiklis';
import { UzsiemimuValdiklis } from './valdikliai/uzsiemimu.valdiklis';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_NAME ?? 'noodle',
      entities: VISI_MODELIAI,
      synchronize: true, // lentelės sukuriamos pagal modelius
    }),
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? 'noodle-slaptas-raktas',
      signOptions: { expiresIn: '12h' },
    }),
  ],
  controllers: [
    AutentifikacijosValdiklis,
    ProfiliuValdiklis,
    SertifikatuValdiklis,
    KursuValdiklis,
    UzsiemimuValdiklis,
    RekomendacijuValdiklis,
    TestuValdiklis,
    DiVertinimoValdiklis,
    UzduociuValdiklis,
    PazangosValdiklis,
    StatistikosValdiklis,
    ApdovanojimuValdiklis,
    RizikosVertinimoValdiklis,
  ],
  providers: [
    // Valdikliai, į kuriuos kreipiasi kiti valdikliai
    DiVertinimoValdiklis,
    PazangosValdiklis,
    // Išorinių sistemų sąsajos
    DiSasaja,
    ElPastoSasaja,
    // Prisijungimo ir teisių tikrinimas visiems valdikliams
    { provide: APP_GUARD, useClass: TeisiuSargas },
  ],
})
export class AppModule {}
