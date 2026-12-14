import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ApplyDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  motivation_message?: string;
}

export class AcceptDto {
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  agreed_amount: number;
}

export class RejectDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class RespondDto {
  @IsIn(['accept', 'decline'])
  decision: 'accept' | 'decline';
}
