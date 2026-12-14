import { Body, Controller, Get, Module, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../common/session';
import type { SessionUser } from '../common/session';
import { DatabaseModule } from '../database/database.module';
import { OfferDto } from './offers.dto';
import { OffersService } from './offers.service';

@Controller()
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Get('me/offers')
  listMine(
    @CurrentUser() user: SessionUser,
    @Query() query: { q?: string; status?: string; page?: string; page_size?: string },
  ) {
    return this.offers.listMine(user, query);
  }

  @Post('offers')
  create(@CurrentUser() user: SessionUser, @Body() dto: OfferDto) {
    return this.offers.create(user, dto);
  }

  @Get('offers/:offerId')
  get(@CurrentUser() user: SessionUser, @Param('offerId', ParseUUIDPipe) offerId: string) {
    return this.offers.get(user, offerId);
  }

  @Patch('offers/:offerId')
  update(@CurrentUser() user: SessionUser, @Param('offerId', ParseUUIDPipe) offerId: string, @Body() dto: OfferDto) {
    return this.offers.update(user, offerId, dto);
  }

  @Post('offers/:offerId/publish')
  publish(@CurrentUser() user: SessionUser, @Param('offerId', ParseUUIDPipe) offerId: string) {
    return this.offers.publish(user, offerId);
  }
}

@Module({ imports: [DatabaseModule], controllers: [OffersController], providers: [OffersService], exports: [OffersService] })
export class OffersModule {}
