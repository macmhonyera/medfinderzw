import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { PharmacyResponseAction } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RespondReservationDto {
  @ApiProperty({
    enum: PharmacyResponseAction,
    example: PharmacyResponseAction.CONFIRMED,
    description: 'CONFIRMED or DECLINED',
  })
  @IsEnum(PharmacyResponseAction)
  action: PharmacyResponseAction;

  @ApiPropertyOptional({
    example: 'Your medicine is reserved. Come any time before 20:00.',
    description: 'Message sent to the patient — required when declining',
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  message?: string;
}
