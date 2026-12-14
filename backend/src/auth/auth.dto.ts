import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import type { Role } from '../common/session';

const ROLES: Role[] = ['delegator', 'collaborator'];

// Les noms de champs sont ceux du JSON du contrat (snake_case) : une erreur 422
// sur "phone_number" désigne directement le champ du formulaire du même nom.
export class RegisterDto {
  @IsIn(ROLES)
  role: Role;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  last_name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  first_name: string;

  // Format international : + puis 8 à 15 chiffres (ex. +22997000000).
  @Matches(/^\+[1-9]\d{7,14}$/)
  phone_number: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  profession: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @IsBoolean()
  @Equals(true)
  accept_cgu: boolean;
}

export class LoginDto {
  // Email, numéro de téléphone ou nom d'utilisateur.
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

export class ActiveRoleDto {
  @IsIn(ROLES)
  activeRole: Role;
}
