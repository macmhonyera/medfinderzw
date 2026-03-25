import { IsInt, IsOptional, IsString, Length, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReservationDto {
  @ApiProperty({
    description: 'Pharmacy branch ID from the search result',
    example: 'cxxxxxxxxxxxxxxxxxxxxxxxx',
  })
  @IsString()
  branchId: string;

  @ApiProperty({
    description: 'InventoryItem ID from the search result — locks the specific product and price',
    example: 'cxxxxxxxxxxxxxxxxxxxxxxxx',
  })
  @IsString()
  inventoryItemId: string;

  @ApiProperty({
    example: 1,
    description: 'Number of packs to reserve (must be ≤ quantityPacks in stock)',
  })
  @IsInt()
  @Min(1)
  quantityPacks: number;

  @ApiPropertyOptional({
    example: 'I need the 500mg strength, not 250mg. Please confirm before I come in.',
    description: 'Optional message from the patient to the pharmacy',
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  notes?: string;
}
