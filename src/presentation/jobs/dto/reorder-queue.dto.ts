import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class ReorderQueueDto {
  @ApiProperty({
    type: [String],
    description: 'All WAITING job IDs in the desired order',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  orderedJobIds!: string[];
}
