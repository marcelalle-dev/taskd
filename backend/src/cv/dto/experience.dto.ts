import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';
export class ExperienceDto { @IsString() @MaxLength(200) name:string; @IsDateString() startDate:string; @IsOptional() @IsDateString() endDate?:string; @IsOptional() @IsString() @MaxLength(2000) activity?:string; }
