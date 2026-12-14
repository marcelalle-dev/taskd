import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/; // "AAAA-MM"

export class JobProfileDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  title: string;
}

export class ExperienceDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @Matches(MONTH)
  start_date: string;

  // null = expérience en cours
  @IsOptional()
  @ValidateIf((_o, value) => value !== null)
  @Matches(MONTH)
  end_date?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  activity?: string;
}

export class CvSkillDto {
  @IsUUID()
  skill_id: string;

  @IsOptional()
  @IsString()
  name?: string; // lecture seule, ignoré

  @IsOptional()
  @IsString()
  @MaxLength(120)
  function?: string;
}

export class CvDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  function: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  biography?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ExperienceDto)
  experiences?: ExperienceDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => CvSkillDto)
  skills?: CvSkillDto[];
}
