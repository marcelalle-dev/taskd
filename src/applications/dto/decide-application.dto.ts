import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export class DecideApplicationDto { @IsIn(['selected','rejected']) decision:'selected'|'rejected'; @IsOptional() @IsString() @MaxLength(1000) reason?:string; }
