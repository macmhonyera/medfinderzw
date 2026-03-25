import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// Accepts standard cuid() output OR human-readable seed IDs (e.g. "branch-001")
const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

/**
 * Validates that a route parameter is a non-empty alphanumeric/hyphen/underscore
 * string before it reaches the service layer.
 */
@Injectable()
export class ParseCuidPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!ID_REGEX.test(value)) {
      throw new BadRequestException(`Invalid ID format: "${value}"`);
    }
    return value;
  }
}
