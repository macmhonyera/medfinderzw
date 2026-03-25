import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'tendai@example.com' })
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @ApiProperty({ example: 'Tendai' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Moyo' })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({
    example: '+263771234567',
    description: 'Zimbabwe number — must start with +263',
  })
  @IsOptional()
  @Matches(/^\+263\d{9}$/, {
    message: 'Phone must be a valid Zimbabwe number (+263XXXXXXXXX)',
  })
  phone?: string;

  @ApiProperty({ example: 'SecurePass1!' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password: string;

  @ApiPropertyOptional({
    enum: [Role.PATIENT, Role.PHARMACIST],
    default: Role.PATIENT,
    description: 'ADMIN role cannot be self-assigned',
  })
  @IsOptional()
  @IsEnum([Role.PATIENT, Role.PHARMACIST], {
    message: 'Role must be PATIENT or PHARMACIST',
  })
  role?: Role;
}
