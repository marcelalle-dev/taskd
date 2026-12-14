import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { CurrentUser } from '../common/session';
import type { SessionUser } from '../common/session';
import { DatabaseModule } from '../database/database.module';
import { CvDto, JobProfileDto } from './profile.dto';
import { ProfileService } from './profile.service';

@Controller()
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get('me/job-profiles')
  listJobProfiles(@CurrentUser() user: SessionUser) {
    return this.profile.listJobProfiles(user);
  }

  @Post('me/job-profiles')
  addJobProfile(@CurrentUser() user: SessionUser, @Body() dto: JobProfileDto) {
    return this.profile.addJobProfile(user, dto.title);
  }

  @Delete('me/job-profiles/:id')
  @HttpCode(204)
  async deleteJobProfile(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.profile.deleteJobProfile(user, id);
  }

  @Get('me/cv')
  getCv(@CurrentUser() user: SessionUser) {
    return this.profile.getCv(user);
  }

  @Put('me/cv')
  saveCv(@CurrentUser() user: SessionUser, @Body() dto: CvDto) {
    return this.profile.saveCv(user, dto);
  }

  @Get('collaborators/:userId/profile')
  publicProfile(
    @CurrentUser() user: SessionUser,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query('task_id') taskId?: string,
  ) {
    return this.profile.publicProfile(user, userId, taskId || undefined);
  }
}

@Module({ imports: [DatabaseModule], controllers: [ProfileController], providers: [ProfileService] })
export class ProfileModule {}
