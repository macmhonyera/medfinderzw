import { IsNumber, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CoordsDto {
  @ApiProperty({ example: -17.8292, description: 'Latitude (decimal degrees)' })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: 31.0522, description: 'Longitude (decimal degrees)' })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;
}

export class RadiusCoordsDto extends CoordsDto {
  @ApiPropertyOptional({
    example: 10,
    description: 'Search radius in kilometres (1–50, default 10)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  radius: number = 10;
}
