import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

// Montant entier en XOF (pas de décimales). La règle "max > min" est vérifiée par le service.
export class MoneyDto {
  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  min: number;

  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  max: number;
}

export class OfferDto {
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ValidateNested()
  @Type(() => MoneyDto)
  @IsNotEmpty()
  budget: MoneyDto;
}
