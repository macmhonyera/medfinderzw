import { IsString, IsOptional, IsUrl, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdatePharmacyDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200)
  name?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300)
  legalName?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional() @IsOptional() @IsUrl() @MaxLength(500)
  website?: string;

  @ApiPropertyOptional() @IsOptional() @IsUrl() @MaxLength(500)
  logoUrl?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000)
  registrationNote?: string;
}
