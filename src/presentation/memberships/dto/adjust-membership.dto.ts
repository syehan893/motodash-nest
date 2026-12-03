import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class AdjustMembershipDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  visitsRemaining?: number | null;

  @ApiPropertyOptional({ example: '2027-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsISO8601()
  expiresAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerPhone?: string | null;
}
