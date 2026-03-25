import { IsString, Length, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SuggestDrugsDto {
  @ApiProperty({
    example: 'I have a headache and fever since yesterday',
    description: 'Patient\'s symptoms or condition description (2–500 characters)',
  })
  @IsString()
  @Length(2, 500)
  symptoms: string;

  @ApiPropertyOptional({
    example: 'Pain Relief',
    description: 'Optional category context to focus the suggestions',
  })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  category?: string;
}
