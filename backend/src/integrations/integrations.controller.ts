import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IntegrationsService } from './integrations.service';
import { WebhookPayloadDto } from './dto/webhook-payload.dto';

@ApiTags('Integrations')
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  /**
   * POS / third-party system pushes a stock update.
   * No JWT required — authenticated via webhook key in the URL.
   */
  @Post('webhook/:key')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'POS webhook — push a stock update for a branch',
    description:
      'Authenticated via the webhook key generated in the pharmacy settings. ' +
      'The key is tied to a specific branch. No JWT required.',
  })
  handleWebhook(
    @Param('key') key: string,
    @Body() dto: WebhookPayloadDto,
  ) {
    return this.integrationsService.handleWebhook(key, dto);
  }
}
