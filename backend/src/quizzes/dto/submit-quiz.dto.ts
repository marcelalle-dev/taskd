import { Type } from 'class-transformer'; import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator'; import { QuizAnswerDto } from './quiz-answer.dto';
export class SubmitQuizDto { @IsArray() @ArrayMinSize(1) @ValidateNested({each:true}) @Type(()=>QuizAnswerDto) answers:QuizAnswerDto[]; }
