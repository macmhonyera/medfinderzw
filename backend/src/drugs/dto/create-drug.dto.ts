import {
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDrugDto {
  @ApiProperty({
    example: 'Amoxicillin',
    description: 'International Non-proprietary Name (INN) / generic name',
  })
  @IsString()
  @Length(1, 200)
  name: string;

  @ApiPropertyOptional({
    example: 'J01CA04',
    description: 'WHO Anatomical Therapeutic Chemical code',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]\d{2}[A-Z]{2}\d{2}$/, {
    message: 'atcCode must follow the format A00AA00',
  })
  atcCode?: string;

  @ApiProperty({
    example: 'Antibiotic',
    description: 'Therapeutic category, e.g. Antibiotic, Antidiabetic, Antimalarial',
  })
  @IsString()
  category: string;

  @ApiPropertyOptional({
    example: 'Broad-spectrum beta-lactam antibiotic for respiratory and urinary infections',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  requiresPrescription?: boolean;

  @ApiPropertyOptional({
    default: false,
    description: 'True for Schedule III/IV/V controlled substances',
  })
  @IsOptional()
  @IsBoolean()
  isControlled?: boolean;

  @ApiPropertyOptional({
    default: false,
    description: 'Is this drug on the Zimbabwe Essential Medicines List?',
  })
  @IsOptional()
  @IsBoolean()
  isOnZimEML?: boolean;

  @ApiPropertyOptional({ description: 'Internal pharmacist-facing notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}
