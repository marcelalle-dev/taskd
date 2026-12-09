import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { RolesModule } from './roles/roles.module';
import { ProfileModule } from './profile/profile.module';
import { OffersModule } from './offers/offers.module';
import { TasksModule } from './tasks/tasks.module';
import { ApplicationsModule } from './applications/applications.module';
import { CvModule } from './cv/cv.module';
import { SkillsModule } from './skills/skills.module';
import { QuizzesModule } from './quizzes/quizzes.module';
export const { ObserveModule, ObserveInstrument } = createObserveModule();
@Module({ imports:[ConfigModule.forRoot({isGlobal:true}),ObserveModule.forRoot({appKey:process.env.OBSERVE_APP_KEY??'YOUR_APP_KEY',appSecret:process.env.OBSERVE_APP_SECRET??'YOUR_APP_SECRET',serviceId:'gestion-taches-backend'}),DatabaseModule,AuthModule,RolesModule,ProfileModule,OffersModule,TasksModule,ApplicationsModule,CvModule,SkillsModule,QuizzesModule],controllers:[AppController],providers:[AppService] })
export class AppModule {}
