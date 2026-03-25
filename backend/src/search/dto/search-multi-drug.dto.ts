import { IsArray, IsString, ArrayMinSize, ArrayMaxSize, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { RadiusCoordsDto } from '../../location/dto/coords.dto';

export class SearchMultiDrugDto extends RadiusCoordsDto {
  @ApiProperty({
    example: ['amoxicillin', 'metformin', 'paracetamol'],
    description:
      'List of drug names to search for simultaneously (2–10 drugs). ' +
      'Brand names and aliases are resolved automatically.',
    isArray:  true,
    type:     String,
    minItems: 1,
    maxItems: 10,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(2, 200, { each: true })
  drugs: string[];
}
