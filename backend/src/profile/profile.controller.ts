import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
@Controller('profile') @UseGuards(AuthGuard('jwt'))
export class ProfileController {
  constructor(private readonly service: ProfileService) {}
  @Get() get(@Req() req: any) { return this.service.get(req.user.id); }
  @Patch() update(@Req() req: any, @Body() dto: UpdateProfileDto) { return this.service.update(req.user.id, dto); }
}
