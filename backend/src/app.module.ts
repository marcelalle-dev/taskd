import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { ApplicationsModule } from './applications/applications.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { OffersModule } from './offers/offers.module';
import { ProfileModule } from './profile/profile.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { SkillsModule } from './skills/skills.module';
import { TasksModule } from './tasks/tasks.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

// Routes du contrat OpenAPI suivi par le frontend (voir README-API.md).
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'gestion-taches-backend',
    }),
    DatabaseModule,
    AuthModule,
    ProfileModule,
    SkillsModule,
    OffersModule,
    TasksModule,
    QuizzesModule,
    ApplicationsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
