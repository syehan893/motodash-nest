import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsOptional, IsUUID } from 'class-validator';

export class AnalyticsQueryDto {
  @ApiPropertyOptional({
    enum: ['today', '7d', '30d', 'custom'],
    default: 'today',
  })
  @IsOptional()
  @IsIn(['today', '7d', '30d', 'custom'])
  preset?: 'today' | '7d' | '30d' | 'custom';

  @ApiPropertyOptional({ description: 'ISO datetime, required for custom' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ description: 'ISO datetime, required for custom' })
  @IsOptional()
  @IsISO8601()
  to?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
