import { IsOptional, IsString, IsUrl, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Creates the parent Pharmacy entity.
 * Every new pharmacy must also supply a CreateBranchDto for its first location.
 */
export class CreatePharmacyDto {
  @ApiProperty({ example: 'City Health Pharmacy' })
  @IsString()
  @Length(2, 200)
  name: string;

  @ApiPropertyOptional({
    example: 'City Health Pharmaceuticals (Pvt) Ltd',
    description: 'Registered company name if different from trading name',
  })
  @IsOptional()
  @IsString()
  legalName?: string;

  @ApiPropertyOptional({ example: "Harare's trusted pharmacy chain since 1998." })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'https://cityhealth.co.zw' })
  @IsOptional()
  @IsUrl()
  website?: string;
}
