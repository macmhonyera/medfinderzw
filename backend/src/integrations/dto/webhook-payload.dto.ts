import { IsString, IsOptional, IsBoolean, IsNumber, IsIn, Min, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DrugForm } from '@prisma/client';

export class WebhookPayloadDto {
  @ApiProperty({ description: 'Drug name (generic or brand) — must match catalogue' })
  @IsString() @MaxLength(200)
  drug: string;

  @ApiPropertyOptional({ description: 'Strength e.g. "500mg"' })
  @IsOptional() @IsString() @MaxLength(100)
  strength?: string;

  @ApiPropertyOptional({ enum: Object.values(DrugForm) })
  @IsOptional()
  @IsIn(Object.values(DrugForm))
  form?: DrugForm;

  @ApiPropertyOptional({ description: 'Current quantity in packs' })
  @IsOptional() @IsNumber() @Min(0)
  quantityPacks?: number;

  @ApiPropertyOptional({ description: 'Override in-stock flag (defaults to quantityPacks > 0)' })
  @IsOptional() @IsBoolean()
  inStock?: boolean;

  @ApiPropertyOptional({ description: 'Price per pack in USD' })
  @IsOptional() @IsNumber() @Min(0)
  pricePerPack?: number;
}
