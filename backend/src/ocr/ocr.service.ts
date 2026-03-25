import { Injectable, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';

export interface OcrResult {
  drugs: string[];
  rawText: string;
}

@Injectable()
export class OcrService {
  private readonly client: Anthropic;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('ANTHROPIC_API_KEY');
    this.client = apiKey ? new Anthropic({ apiKey }) : (null as any);
  }

  async extractDrugsFromPrescription(
    base64Image: string,
    mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif',
  ): Promise<OcrResult> {
    if (!base64Image || base64Image.length < 100) {
      throw new BadRequestException('Invalid image data');
    }

    if (!this.client) {
      throw new ServiceUnavailableException('OCR service is not configured (missing ANTHROPIC_API_KEY)');
    }

    let message: Anthropic.Message;
    try {
      message = await this.client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: mediaType, data: base64Image },
              },
              {
                type: 'text',
                text: `You are a prescription OCR assistant for a pharmacy app in Zimbabwe.

Look at this prescription image and extract ONLY the medicine/drug names.

Rules:
- Return ONLY the drug names (generic or brand), one per line
- Include the strength/dosage if written (e.g. "Amoxicillin 500mg")
- Do NOT include dosage instructions, quantities, doctor names, dates, or any other text
- If you cannot read the image or it is not a prescription, return the word: NONE
- Maximum 10 drugs

Respond with just the list, nothing else. Example:
Amoxicillin 500mg
Metformin 850mg
Paracetamol 500mg`,
              },
            ],
          },
        ],
      });
    } catch (err: any) {
      throw new ServiceUnavailableException(
        `OCR service error: ${err?.message ?? 'Unknown error'}`,
      );
    }

    const rawText = message.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as Anthropic.TextBlock).text)
      .join('\n')
      .trim();

    if (rawText === 'NONE' || !rawText) {
      return { drugs: [], rawText };
    }

    const drugs = rawText
      .split('\n')
      .map((line) => line.replace(/^[\d\.\-\*\•]+\s*/, '').trim())  // strip leading bullets/numbers
      .filter((line) => line.length >= 2 && line.length <= 200)
      .slice(0, 10);

    return { drugs, rawText };
  }
}
