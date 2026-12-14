import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
export class UpdateOfferDto {
 @IsOptional() @IsString() @MinLength(5) @MaxLength(120) name?: string;
 @IsOptional() @Type(() => Number) @IsInt() @Min(1) minBudget?: number;
 @IsOptional() @Type(() => Number) @IsInt() @Min(2) maxBudget?: number;
 @IsOptional() @IsString() @IsIn(['XOF','EUR']) currency?: string;
 @IsOptional() @IsString() @MaxLength(5000) description?: string;
}
