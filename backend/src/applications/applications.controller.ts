import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common'; import { AuthGuard } from '@nestjs/passport'; import { ApplicationsService } from './applications.service'; import { CreateApplicationDto } from './dto/create-application.dto'; import { DecideApplicationDto } from './dto/decide-application.dto';
@Controller('applications') @UseGuards(AuthGuard('jwt')) export class ApplicationsController {
 constructor(private readonly service:ApplicationsService){}
 @Post('/offers/:offerId') apply(@Req() req:any,@Param('offerId') id:string,@Body() dto:CreateApplicationDto){return this.service.apply(req.user.id,id,dto);}
 @Get('mine') mine(@Req() req:any){return this.service.mine(req.user.id);}
 @Get('/offers/:offerId') received(@Req() req:any,@Param('offerId') id:string){return this.service.received(req.user.id,id);}
 @Patch('/offers/:offerId/:collaboratorId') decide(@Req() req:any,@Param('offerId') offerId:string,@Param('collaboratorId') collaboratorId:string,@Body() dto:DecideApplicationDto){return this.service.decide(req.user.id,offerId,collaboratorId,dto);}
}
