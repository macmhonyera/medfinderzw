import { IsOptional, IsString, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddFavoriteDto {
  @ApiProperty({ description: 'PharmacyBranch ID to bookmark' })
  @IsString()
  branchId: string;

  @ApiPropertyOptional({
    example: 'Closest to my workplace',
    description: 'Personal note for this favourite',
  })
  @IsOptional()
  @IsString()
  @Length(0, 200)
  notes?: string;
}
