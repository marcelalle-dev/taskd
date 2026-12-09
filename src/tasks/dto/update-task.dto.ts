import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
export class UpdateTaskDto {
 @IsOptional() @IsString() @MinLength(5) @MaxLength(120) name?:string;
 @IsOptional() @IsString() @MinLength(30) @MaxLength(5000) description?:string;
 @IsOptional() @IsDateString() deadline?:string;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) minBudget?:number;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(2) maxBudget?:number;
 @IsOptional() @IsString() @IsIn(['beginner','intermediate','confirmed','expert']) requiredLevel?:string;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) placesCount?:number;
 @IsOptional() @IsString() @IsIn(['draft','published','selecting','assigned','in_progress','delivered','validated','closed','disputed','cancelled']) status?:string;
 @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(8) @IsUUID('4',{each:true}) skillIds?:string[];
}
