import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { JobStatus } from '../../../domain/enums/job-status.enum';

export class UpdateJobStatusDto {
  @ApiProperty({
    enum: JobStatus,
    description:
      'Forward-only: WAITING→WASHING→DRYING→READY→COMPLETED, or CANCELLED',
  })
  @IsEnum(JobStatus)
  toStatus!: JobStatus;

  @ApiPropertyOptional({
    description: 'Required when toStatus is COMPLETED (cash payment)',
    example: 35000,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  paidAmountCents?: number;
}
