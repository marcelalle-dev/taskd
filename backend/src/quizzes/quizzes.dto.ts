import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class QuizOptionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  label: string;

  @IsBoolean()
  is_correct: boolean;
}

export class QuizQuestionDto {
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  statement: string;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(3600)
  duration_seconds?: number;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => QuizOptionDto)
  options: QuizOptionDto[];
}

export class QuizDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionDto)
  questions: QuizQuestionDto[];
}

export class AnswerDto {
  @IsUUID()
  question_id: string;

  @IsUUID()
  option_id: string;
}
