import { Body, Controller, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../common/session';
import type { SessionUser } from '../common/session';
import { DatabaseModule } from '../database/database.module';
import { QuizzesModule } from '../quizzes/quizzes.module';
import { TasksModule } from '../tasks/tasks.module';
import { AcceptDto, ApplyDto, RejectDto, RespondDto } from './applications.dto';
import { ApplicationsService } from './applications.service';

@Controller()
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Post('tasks/:taskId/applications')
  apply(@CurrentUser() user: SessionUser, @Param('taskId', ParseUUIDPipe) taskId: string, @Body() dto: ApplyDto) {
    return this.applications.apply(user, taskId, dto.motivation_message);
  }

  @Get('tasks/:taskId/applications')
  list(
    @CurrentUser() user: SessionUser,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Query('include_rejected') includeRejected?: string,
  ) {
    return this.applications.listForTask(user, taskId, includeRejected === 'true');
  }

  @Delete('applications/:applicationId')
  @HttpCode(204)
  async withdraw(@CurrentUser() user: SessionUser, @Param('applicationId', ParseUUIDPipe) applicationId: string) {
    await this.applications.withdraw(user, applicationId);
  }

  @Post('applications/:applicationId/accept')
  @HttpCode(200)
  accept(@CurrentUser() user: SessionUser, @Param('applicationId', ParseUUIDPipe) id: string, @Body() dto: AcceptDto) {
    return this.applications.accept(user, id, dto.agreed_amount);
  }

  @Post('applications/:applicationId/reject')
  @HttpCode(200)
  reject(@CurrentUser() user: SessionUser, @Param('applicationId', ParseUUIDPipe) id: string, @Body() dto: RejectDto) {
    return this.applications.reject(user, id, dto.reason);
  }

  @Post('applications/:applicationId/retest')
  @HttpCode(204)
  async retest(@CurrentUser() user: SessionUser, @Param('applicationId', ParseUUIDPipe) id: string) {
    await this.applications.retest(user, id);
  }

  @Post('applications/:applicationId/respond')
  @HttpCode(200)
  respond(@CurrentUser() user: SessionUser, @Param('applicationId', ParseUUIDPipe) id: string, @Body() dto: RespondDto) {
    return this.applications.respond(user, id, dto.decision);
  }
}

@Module({
  imports: [DatabaseModule, TasksModule, QuizzesModule],
  controllers: [ApplicationsController],
  providers: [ApplicationsService],
})
export class ApplicationsModule {}
