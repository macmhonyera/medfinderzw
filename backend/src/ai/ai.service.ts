import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface DrugSuggestionResult {
  drugs:  string[];   // generic drug names to search for
  advice: string;     // one-line pharmacist note
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL          = 'openai/gpt-4o-mini';

const SYSTEM_PROMPT = `You are a clinical pharmacist assistant for MedFinderZW, a pharmacy-finder app used in Zimbabwe.
Your job is to help patients identify relevant generic drug names to search for based on their described symptoms or condition.

Rules:
- Suggest 3–5 generic (INN) drug names that are commonly available at Zimbabwean pharmacies.
- Prioritise drugs on the Zimbabwe Essential Medicines List (EML) where possible.
- Do NOT diagnose illness. Only suggest medicines to search for.
- Keep "advice" to one helpful sentence (e.g. "Always consult a pharmacist before purchasing").
- Respond ONLY with valid JSON — no markdown, no extra text.

Response format:
{"drugs":["DrugName1","DrugName2","DrugName3"],"advice":"One-line advice here."}`;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string | null;

  constructor(private readonly config: ConfigService) {
    this.apiKey = config.get<string>('OPENROUTER_API_KEY') || null;
  }

  async suggestDrugs(symptoms: string, category?: string): Promise<DrugSuggestionResult> {
    if (!this.apiKey) {
      throw new ServiceUnavailableException('AI service is not configured');
    }

    const userMessage = category
      ? `Category context: ${category}\nPatient symptoms: ${symptoms}`
      : `Patient symptoms: ${symptoms}`;

    try {
      const res = await fetch(OPENROUTER_URL, {
        method:  'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type':  'application/json',
          'HTTP-Referer':  'https://medfinderzw.app',
          'X-Title':       'MedFinderZW',
        },
        body: JSON.stringify({
          model:       MODEL,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user',   content: userMessage },
          ],
          temperature: 0.3,
          max_tokens:  256,
        }),
        signal: AbortSignal.timeout(20_000),
      });

      const responseJson = await res.json();
      const content: string = responseJson?.choices?.[0]?.message?.content ?? '';

      // Strip any accidental markdown fences before parsing
      const cleanJson = content.replace(/```json?|```/g, '').trim();
      const parsed = JSON.parse(cleanJson) as DrugSuggestionResult;

      if (!Array.isArray(parsed.drugs) || typeof parsed.advice !== 'string') {
        throw new Error('Unexpected shape from AI response');
      }

      return {
        drugs:  parsed.drugs.slice(0, 5),
        advice: parsed.advice,
      };
    } catch (err) {
      this.logger.error(`OpenRouter request failed: ${(err as Error).message}`);
      // Return a safe fallback so the UI never hard-crashes
      return {
        drugs:  [],
        advice: 'AI suggestions unavailable. Please use the search bar or ask a pharmacist.',
      };
    }
  }
}
