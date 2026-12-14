import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
export class AddCvSkillDto { @IsUUID('4') skillId:string; @IsOptional() @IsString() @MaxLength(200) function?:string; }
