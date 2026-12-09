import { IsUUID } from 'class-validator'; export class QuizAnswerDto { @IsUUID('4') questionId:string; @IsUUID('4') optionId:string; }
