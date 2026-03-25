import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DrugForm } from '@prisma/client';

export class UpsertInventoryDto {
  @ApiProperty({
    example: 'drug-001',
    description: 'Drug ID from the catalogue',
  })
  @IsString()
  drugId: string;

  @ApiPropertyOptional({
    example: 'Amoxil',
    description: 'Brand being stocked; omit for unbranded/generic',
  })
  @IsOptional()
  @IsString()
  brandName?: string;

  @ApiProperty({ enum: DrugForm, example: DrugForm.CAPSULE })
  @IsEnum(DrugForm, { message: 'form must be a valid DrugForm value' })
  form: DrugForm;

  @ApiProperty({
    example: '500mg',
    description: 'Dosage strength e.g. "500mg", "250mg/5ml", "10mg/2ml"',
  })
  @IsString()
  strength: string;

  @ApiProperty({
    example: 21,
    description: 'Number of units per pack (e.g. 21 capsules per blister pack)',
  })
  @IsInt()
  @Min(1)
  @Max(10_000)
  packSize: number;

  @ApiPropertyOptional({
    example: 'capsule',
    description: 'Unit label for display: tablet | capsule | bottle | ampoule | sachet | vial',
  })
  @IsOptional()
  @IsIn(['tablet', 'capsule', 'bottle', 'ampoule', 'sachet', 'vial', 'strip', 'tube', 'syrup'])
  unit?: string;

  @ApiProperty({
    example: 5.25,
    description: 'Retail price per pack in USD',
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  pricePerPack: number;

  @ApiProperty({ example: 40, description: 'Number of packs currently in stock' })
  @IsInt()
  @Min(0)
  quantityPacks: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Defaults to true when quantityPacks > 0',
  })
  @IsOptional()
  @IsBoolean()
  inStock?: boolean;

  @ApiPropertyOptional({ example: 2025, description: 'Expiry year (optional)' })
  @IsOptional()
  @IsInt()
  @Min(2024)
  @Max(2100)
  expiryYear?: number;

  @ApiPropertyOptional({ example: 12, description: 'Expiry month 1–12 (optional)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  expiryMonth?: number;

  @ApiPropertyOptional({
    example: 'Received new shipment',
    description: 'Optional audit reason for this update — stored in structured log',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
