import { Module } from '@nestjs/common'; import { AuthModule } from '../auth/auth.module'; import { DatabaseModule } from '../database/database.module'; import { CvController } from './cv.controller'; import { CvService } from './cv.service';
@Module({imports:[AuthModule,DatabaseModule],controllers:[CvController],providers:[CvService]}) export class CvModule {}
