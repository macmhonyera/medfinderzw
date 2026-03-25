import { IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Tendai' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Moyo' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ example: '+263771234567' })
  @IsOptional()
  @Matches(/^\+263\d{9}$/, {
    message: 'Phone must be a valid Zimbabwe number (+263XXXXXXXXX)',
  })
  phone?: string;
}

export class ChangePasswordDto {
  @ApiPropertyOptional({ example: 'OldPassword1!' })
  @IsString()
  currentPassword: string;

  @ApiPropertyOptional({ example: 'NewPassword2!' })
  @IsString()
  @MinLength(8)
  newPassword: string;
}
