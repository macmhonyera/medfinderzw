import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Matches,
  Length,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBranchDto {
  @ApiProperty({
    example: 'CBD Branch',
    description: 'For single-location pharmacies, repeat the pharmacy name',
  })
  @IsString()
  @Length(2, 200)
  name: string;

  @ApiProperty({ example: '12 Sam Nujoma Street' })
  @IsString()
  address: string;

  @ApiPropertyOptional({ example: 'Harare CBD' })
  @IsOptional()
  @IsString()
  suburb?: string;

  @ApiProperty({ example: 'Harare' })
  @IsString()
  city: string;

  @ApiProperty({ example: -17.8292 })
  @IsLatitude()
  latitude: number;

  @ApiProperty({ example: 31.0522 })
  @IsLongitude()
  longitude: number;

  @ApiProperty({ example: '+263242123456' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ example: '+263771234567' })
  @IsOptional()
  @Matches(/^\+\d{7,15}$/, { message: 'whatsapp must be a valid international number' })
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'info@cityhealth.co.zw' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    example: '08:00',
    description: 'Opening time in 24-hour HH:MM format',
  })
  @Matches(/^\d{2}:\d{2}$/, { message: 'openingTime must be HH:MM' })
  openingTime: string;

  @ApiProperty({ example: '20:00' })
  @Matches(/^\d{2}:\d{2}$/, { message: 'closingTime must be HH:MM' })
  closingTime: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isOpen24h?: boolean;

  @ApiPropertyOptional({ type: [String], example: ['CASH', 'ECOCASH', 'VISA'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  paymentMethods?: string[];

  @ApiPropertyOptional({ type: [String], example: ['CIMAS', 'PSMAS'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  acceptedMedicalAids?: string[];
}
