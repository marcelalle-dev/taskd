import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
export class CreateTaskDto {
 @IsString() @MinLength(5) @MaxLength(120) name:string;
 @IsString() @MinLength(30) @MaxLength(5000) description:string;
 @IsDateString() deadline:string;
 @Type(()=>Number) @IsInt() @Min(1) minBudget:number;
 @Type(()=>Number) @IsInt() @Min(2) maxBudget:number;
 @IsOptional() @IsString() @IsIn(['beginner','intermediate','confirmed','expert']) requiredLevel?:string;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) placesCount?:number;
 @IsArray() @ArrayMinSize(1) @ArrayMaxSize(8) @IsUUID('4',{each:true}) skillIds:string[];
 @IsOptional() @IsString() @IsIn(['draft','published']) status?:string;
}
