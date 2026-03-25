import { IsEnum, IsString, Length } from 'class-validator';
import { DrugAliasType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAliasDto {
  @ApiProperty({
    example: 'Flagyl',
    description: 'Brand name, common name, or local shorthand',
  })
  @IsString()
  @Length(1, 200)
  name: string;

  @ApiProperty({
    enum: DrugAliasType,
    example: DrugAliasType.BRAND,
    description: 'BRAND = registered trade name | COMMON = colloquial | SHORTHAND = local abbreviation',
  })
  @IsEnum(DrugAliasType)
  type: DrugAliasType;
}
