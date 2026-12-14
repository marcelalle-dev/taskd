import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';
@Module({imports:[AuthModule,DatabaseModule],controllers:[OffersController],providers:[OffersService],exports:[OffersService]}) export class OffersModule {}
