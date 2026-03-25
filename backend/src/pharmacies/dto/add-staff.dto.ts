import { IsBoolean, IsEmail, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddStaffDto {
  @ApiProperty({
    example: 'jane@cityhealth.co.zw',
    description: 'Email of the PHARMACIST user to add as staff',
  })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({
    description:
      'Restrict this staff member to a specific branch. ' +
      'Omit (or set null) to grant pharmacy-wide access — only owners may do this.',
  })
  @IsOptional()
  @IsString()
  branchId?: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Grant owner privileges: can add branches and manage other staff.',
  })
  @IsOptional()
  @IsBoolean()
  isOwner?: boolean;
}
