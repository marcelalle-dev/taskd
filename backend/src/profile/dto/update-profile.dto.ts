import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) nom?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) prenom?: string;
  @IsOptional() @IsString() @MaxLength(60) pseudo?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MaxLength(120) profession?: string;
}
