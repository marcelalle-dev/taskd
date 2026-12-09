import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OffersService } from './offers.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
@Controller('offers')
export class OffersController {
 constructor(private readonly service: OffersService) {}
 @Post() @UseGuards(AuthGuard('jwt')) create(@Req() req:any,@Body() dto:CreateOfferDto){return this.service.create(req.user.id,dto);}
 @Get('mine') @UseGuards(AuthGuard('jwt')) mine(@Req() req:any){return this.service.list(req.user.id,true);}
 @Get() list(){return this.service.list();}
 @Get(':offerId') get(@Param('offerId') id:string){return this.service.get(id);}
 @Patch(':offerId') @UseGuards(AuthGuard('jwt')) update(@Req() req:any,@Param('offerId') id:string,@Body() dto:UpdateOfferDto){return this.service.update(req.user.id,id,dto);}
 @Delete(':offerId') @UseGuards(AuthGuard('jwt')) remove(@Req() req:any,@Param('offerId') id:string){return this.service.remove(req.user.id,id);}
}
