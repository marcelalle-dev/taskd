import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { CurrentUser, Public } from '../common/session';
import type { SessionUser } from '../common/session';
import { DatabaseModule } from '../database/database.module';
import { TaskStep1Dto, TaskUpdateDto } from './tasks.dto';
import { MAX_FILE_BYTES, TasksService } from './tasks.service';
import type { UploadedFileLike } from './tasks.service';

@Controller()
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post('offers/:offerId/tasks')
  create(@CurrentUser() user: SessionUser, @Param('offerId', ParseUUIDPipe) offerId: string, @Body() dto: TaskStep1Dto) {
    return this.tasks.create(user, offerId, dto);
  }

  @Get('tasks/:taskId')
  get(@CurrentUser() user: SessionUser, @Param('taskId', ParseUUIDPipe) taskId: string) {
    return this.tasks.get(user, taskId);
  }

  @Patch('tasks/:taskId')
  update(@CurrentUser() user: SessionUser, @Param('taskId', ParseUUIDPipe) taskId: string, @Body() dto: TaskUpdateDto) {
    return this.tasks.update(user, taskId, dto);
  }

  @Post('tasks/:taskId/publish')
  @HttpCode(200)
  publish(@CurrentUser() user: SessionUser, @Param('taskId', ParseUUIDPipe) taskId: string) {
    return this.tasks.publish(user, taskId);
  }

  // Un seul fichier par requête, champ "file" (multipart/form-data).
  @Post('tasks/:taskId/attachments')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_BYTES, files: 1 } }))
  addAttachment(
    @CurrentUser() user: SessionUser,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @UploadedFile() file: UploadedFileLike | undefined,
  ) {
    return this.tasks.addAttachment(user, taskId, file);
  }

  @Delete('tasks/:taskId/attachments/:attachmentId')
  @HttpCode(204)
  async deleteAttachment(
    @CurrentUser() user: SessionUser,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ) {
    await this.tasks.deleteAttachment(user, taskId, attachmentId);
  }

  @Get('attachments/:attachmentId/download-url')
  downloadUrl(@CurrentUser() user: SessionUser, @Param('attachmentId', ParseUUIDPipe) attachmentId: string) {
    return this.tasks.downloadUrl(user, attachmentId);
  }

  // Ouvert sans cookie : c'est le jeton signé du lien qui fait foi.
  @Public()
  @Get('attachments/:attachmentId/content')
  async content(
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @Query('token') token: string,
    @Res() res: Response,
  ) {
    const file = await this.tasks.fileForToken(attachmentId, token ?? '');
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(file.absolutePath);
  }

  @Get('open-tasks')
  listOpen(
    @CurrentUser() user: SessionUser,
    @Query() query: { q?: string; skill_ids?: string; page?: string; page_size?: string },
  ) {
    return this.tasks.listOpen(user, query);
  }

  @Get('open-tasks/:taskId')
  getOpen(@CurrentUser() user: SessionUser, @Param('taskId', ParseUUIDPipe) taskId: string) {
    return this.tasks.getOpen(user, taskId);
  }
}

@Module({ imports: [DatabaseModule], controllers: [TasksController], providers: [TasksService], exports: [TasksService] })
export class TasksModule {}
