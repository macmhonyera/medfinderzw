import { IsBoolean, IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { DrugForm } from '@prisma/client';
import { RadiusCoordsDto } from '../../location/dto/coords.dto';

export enum SearchSortBy {
  RELEVANCE = 'relevance',
  DISTANCE  = 'distance',
  PRICE     = 'price',
  NAME      = 'name',
}

/**
 * Query parameters for GET /search
 *
 * Example requests:
 *
 *   Basic:
 *     GET /search?query=amoxicillin&lat=-17.8292&lng=31.0522
 *
 *   With strength + form extracted automatically from query:
 *     GET /search?query=amoxicillin+500mg+capsules&lat=-17.8292&lng=31.0522
 *
 *   Brand name (resolved via alias):
 *     GET /search?query=Flagyl&lat=-17.8292&lng=31.0522
 *
 *   Sorted by price, 15km radius, show out-of-stock too:
 *     GET /search?query=metformin&lat=-17.8292&lng=31.0522&radius=15&sortBy=price&inStockOnly=false
 *
 *   Hard form filter:
 *     GET /search?query=paracetamol&lat=-17.8292&lng=31.0522&form=SYRUP
 */
export class SearchDrugDto extends RadiusCoordsDto {
  @ApiProperty({
    example: 'amoxicillin 500mg',
    description:
      'Drug name, brand name, alias, or colloquial term — e.g. "Flagyl", "Panadol 500mg", ' +
      '"cough syrup". Strength and form hints are extracted automatically. Minimum 2 characters.',
  })
  @IsString()
  @Length(2, 200)
  query: string;

  @ApiPropertyOptional({
    example: 'Harare',
    description: 'City name for search history display (client-supplied after reverse geocoding).',
  })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({
    enum: SearchSortBy,
    default: SearchSortBy.RELEVANCE,
    description:
      'Sort order for results:\n' +
      '- `relevance` (default) — best name/alias match first, distance as tiebreaker\n' +
      '- `distance` — nearest branch first\n' +
      '- `price` — lowest pricePerPack first\n' +
      '- `name` — drug name A–Z',
  })
  @IsOptional()
  @IsEnum(SearchSortBy)
  sortBy?: SearchSortBy;

  @ApiPropertyOptional({
    type: Boolean,
    default: true,
    description:
      'When `true` (default) only branches with current stock are returned. ' +
      'Set `false` to include out-of-stock listings (useful to see who normally carries the drug).',
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'false' || value === false) return false;
    return true;
  })
  inStockOnly?: boolean;

  @ApiPropertyOptional({
    enum: DrugForm,
    description:
      'Hard-filter by drug form. If omitted the form word extracted from the query ' +
      '(e.g. "syrup", "capsules") is used as a soft scoring hint rather than a hard filter.',
    example: 'TABLET',
  })
  @IsOptional()
  @IsEnum(DrugForm)
  form?: DrugForm;

  @ApiPropertyOptional({
    example: '500mg',
    description:
      'Explicit dosage strength filter/hint (e.g. "500mg", "250mg/5ml"). ' +
      'If omitted the strength extracted from the query string is used as a scoring bonus.',
  })
  @IsOptional()
  @IsString()
  @Length(1, 50)
  strength?: string;
}
