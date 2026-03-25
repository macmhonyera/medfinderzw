import { Type } from 'class-transformer';
import {
  IsEmail, IsString, MinLength, MaxLength, IsOptional,
  IsNumber, ValidateNested, IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class OnboardUserDto {
  @ApiProperty() @IsEmail()     email: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(60) firstName: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(60) lastName: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) password: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
}

class OnboardPharmacyDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) legalName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(500) address: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) suburb?: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(100) city: string;
  @ApiProperty() @IsString() @IsNotEmpty() phone: string;
  @ApiPropertyOptional() @IsOptional() @IsString() whatsapp?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiProperty() @IsNumber() latitude: number;
  @ApiProperty() @IsNumber() longitude: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) registrationNote?: string;
}

export class PharmacyOnboardDto {
  @ApiProperty({ type: OnboardUserDto })
  @ValidateNested() @Type(() => OnboardUserDto)
  user: OnboardUserDto;

  @ApiProperty({ type: OnboardPharmacyDto })
  @ValidateNested() @Type(() => OnboardPharmacyDto)
  pharmacy: OnboardPharmacyDto;
}
