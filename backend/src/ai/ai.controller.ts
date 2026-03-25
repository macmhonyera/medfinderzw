import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { SuggestDrugsDto } from './dto/suggest.dto';

@ApiTags('AI')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * POST /api/v1/ai/suggest
   *
   * Accepts a patient's symptom description (and optional category context)
   * and returns a short list of generic drug names to search for, powered
   * by GPT-4o-mini via OpenRouter.
   *
   * No authentication required — public endpoint.
   *
   * Example request:
   *   { "symptoms": "persistent cough and runny nose for 3 days", "category": "Cough & Cold" }
   *
   * Example response:
   *   { "drugs": ["Chlorphenamine", "Salbutamol", "Paracetamol"], "advice": "..." }
   */
  @Post('suggest')
  @ApiOperation({ summary: 'AI drug suggestion from symptoms (GPT-4o-mini)' })
  suggest(@Body() dto: SuggestDrugsDto) {
    return this.aiService.suggestDrugs(dto.symptoms, dto.category);
  }
}
