
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsBoolean,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsString()
  @IsNotEmpty()
  prenom: string;

  @IsString()
  @IsNotEmpty()
  telephone: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  profession: string;

  @IsString()
  @MinLength(8)
  motDePasse: string;

  @IsBoolean()
  acceptCgu: boolean;
}
