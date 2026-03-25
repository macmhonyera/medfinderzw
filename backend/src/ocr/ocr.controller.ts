import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString, IsIn, Length } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OcrService } from './ocr.service';

class ScanPrescriptionDto {
  @IsString()
  @Length(10, 10_000_000)
  image: string; // base64-encoded image data (no data URL prefix)

  @IsString()
  @IsIn(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
}

@ApiTags('OCR')
@Controller('ocr')
export class OcrController {
  constructor(private readonly ocrService: OcrService) {}

  @Post('prescription')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Extract drug names from a prescription photo',
    description: 'Accepts a base64-encoded image and uses Claude vision to extract drug/medicine names. Returns an array of drug name strings ready to populate a multi-drug search.',
  })
  async scanPrescription(@Body() dto: ScanPrescriptionDto) {
    return this.ocrService.extractDrugsFromPrescription(dto.image, dto.mediaType);
  }
}
