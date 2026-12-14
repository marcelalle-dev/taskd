import { IsBoolean, IsString, MaxLength } from 'class-validator';
export class QuizOptionDto { @IsString() @MaxLength(250) title:string; @IsBoolean() isCorrect:boolean; }
