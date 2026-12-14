import { Body, Controller, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { CurrentUser } from '../common/session';
import type { SessionUser } from '../common/session';
import { DatabaseModule } from '../database/database.module';
import { TasksModule } from '../tasks/tasks.module';
import { AnswerDto, QuizDto } from './quizzes.dto';
import { QuizzesService } from './quizzes.service';

@Controller()
export class QuizzesController {
  constructor(private readonly quizzes: QuizzesService) {}

  @Get('tasks/:taskId/quiz')
  getQuiz(@CurrentUser() user: SessionUser, @Param('taskId', ParseUUIDPipe) taskId: string) {
    return this.quizzes.getQuiz(user, taskId);
  }

  @Put('tasks/:taskId/quiz')
  saveQuiz(@CurrentUser() user: SessionUser, @Param('taskId', ParseUUIDPipe) taskId: string, @Body() dto: QuizDto) {
    return this.quizzes.saveQuiz(user, taskId, dto);
  }

  @Get('me/quiz-attempts')
  listMine(@CurrentUser() user: SessionUser) {
    return this.quizzes.listMine(user);
  }

  @Get('quiz-attempts/:attemptId/current-question')
  currentQuestion(@CurrentUser() user: SessionUser, @Param('attemptId', ParseUUIDPipe) attemptId: string) {
    return this.quizzes.currentQuestion(user, attemptId);
  }

  @Post('quiz-attempts/:attemptId/answers')
  @HttpCode(200)
  answer(@CurrentUser() user: SessionUser, @Param('attemptId', ParseUUIDPipe) attemptId: string, @Body() dto: AnswerDto) {
    return this.quizzes.answer(user, attemptId, dto.question_id, dto.option_id);
  }
}

@Module({
  imports: [DatabaseModule, TasksModule],
  controllers: [QuizzesController],
  providers: [QuizzesService],
  exports: [QuizzesService],
})
export class QuizzesModule {}
