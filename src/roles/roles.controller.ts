import { Controller, Post, UseGuards, Req, Param } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesService } from './roles.service';
@Controller('roles')
@UseGuards(AuthGuard('jwt'))
export class RolesController {
  constructor(private readonly service: RolesService) {}
  @Post('delegator/activate') activateDelegator(@Req() req: any) { return this.service.activate(req.user.id, 'delegator'); }
  @Post('collaborator/activate') activateCollaborator(@Req() req: any) { return this.service.activate(req.user.id, 'collaborator'); }
}
