import { SetMetadata } from '@nestjs/common';

export const SKIP_RESPONSE_WRAPPER_KEY = 'skipResponseWrapper';

/**
 * Opt a controller or route handler out of the global ResponseInterceptor.
 * Use this for health checks and any endpoint where a raw response is needed.
 *
 * @example
 * @SkipResponseWrapper()
 * @Get('health')
 * health() { return { status: 'ok' }; }
 */
export const SkipResponseWrapper = () =>
  SetMetadata(SKIP_RESPONSE_WRAPPER_KEY, true);
