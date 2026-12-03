import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { MembershipType } from '../../../domain/enums/membership-type.enum';

export class CreateMembershipPackageDto {
  @ApiProperty({ example: '5-Wash Car Package' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ enum: MembershipType })
  @IsEnum(MembershipType)
  type!: MembershipType;

  @ApiProperty({ example: 150000 })
  @IsInt()
  @Min(0)
  priceCents!: number;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  visitQuota?: number;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(1)
  durationDays?: number;

  @ApiPropertyOptional({
    type: [String],
    description:
      'Service names covered by the package. Empty = covers all services on a job.',
    example: ['Basic Car Wash'],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MinLength(1, { each: true })
  applicableServiceNames?: string[];
}
