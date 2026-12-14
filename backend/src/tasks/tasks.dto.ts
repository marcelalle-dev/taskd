import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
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
import type { Level } from '../common/mappers';
import { MoneyDto } from '../offers/offers.dto';

const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced', 'expert'];

// Étape 1 de l'assistant : POST /offers/{offer_id}/tasks
export class TaskStep1Dto {
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  name: string;

  @IsString()
  @MinLength(30)
  @MaxLength(5000)
  description: string;

  @IsDateString({ strict: true })
  deadline: string;
}

// PATCH /tasks/{task_id} : tout est facultatif.
export class TaskUpdateDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(30)
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  deadline?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(8)
  @IsUUID('all', { each: true })
  skill_ids?: string[];

  @IsOptional()
  @IsIn(LEVELS)
  required_level?: Level;

  @IsOptional()
  @ValidateNested()
  @Type(() => MoneyDto)
  budget?: MoneyDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  places_count?: number;

  // Seule transition demandée par le frontend : clôturer la tâche.
  @IsOptional()
  @IsIn(['completed'])
  status?: 'completed';
}
