import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { SearchDrugDto } from './dto/search-drug.dto';
import { SearchMultiDrugDto } from './dto/search-multi-drug.dto';
import { OptionalJwtGuard } from '../common/guards/optional-jwt.guard';

// ─── Controller ───────────────────────────────────────────────────────────────

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  /**
   * GET /api/v1/search
   *
   * Finds pharmacies near the given coordinates that have the requested drug
   * in stock and returns up to 20 ranked results.
   *
   * ── Query parsing ─────────────────────────────────────────────────────────
   * The `query` field is parsed intelligently before hitting the database:
   *   • Strength tokens are extracted  ("amoxicillin 500mg" → namePart="amoxicillin", strength="500mg")
   *   • Form keywords are extracted    ("cough syrup" → namePart="cough", form=SYRUP)
   *   • The namePart is matched against generic names AND all active aliases,
   *     so "Flagyl" returns Metronidazole results and "Panadol" returns Paracetamol.
   *   • Category matching handles colloquial queries like "cough" or "malaria tablets".
   *
   * ── Ranking ───────────────────────────────────────────────────────────────
   * Results are scored on a tiered ladder:
   *   EXACT drug/alias (100/90) → PREFIX (80/75) → CONTAINS (70/65)
   *   → WORD match (55/50) → CATEGORY (30)
   * Strength (+15) and form (+10) bonuses are added when applicable.
   * Default sort order is relevance DESC, distance ASC as tiebreaker.
   *
   * ── Fallback ──────────────────────────────────────────────────────────────
   * When no results are found the response includes:
   *   • `suggestions` — drugs in the system that matched (regardless of proximity)
   *   • `outOfStockNearbyCount` — how many nearby inventory items exist but are OOS
   *
   * ── Authentication ────────────────────────────────────────────────────────
   * The endpoint is public (no token required).  When a valid JWT is supplied
   * the search is saved to the user's personal history.
   *
   * ── Example request ───────────────────────────────────────────────────────
   * GET /api/v1/search?query=amoxicillin+500mg&lat=-17.8292&lng=31.0522&radius=10&sortBy=relevance
   *
   * ── Example success response ──────────────────────────────────────────────
   * {
   *   "success": true,
   *   "statusCode": 200,
   *   "data": {
   *     "totalFound": 2,
   *     "parsedQuery": { "original": "amoxicillin 500mg", "namePart": "amoxicillin",
   *                      "strengthHint": "500mg", "formHint": null },
   *     "results": [
   *       {
   *         "branchName": "Avenues Rx",
   *         "pharmacyName": "Avenues Pharmacy",
   *         "drugName": "Amoxicillin",
   *         "aliasNames": ["Amoxil"],
   *         "form": "CAPSULE", "strength": "500mg",
   *         "pricePerPack": "4.50", "packSize": 21, "unit": "caps",
   *         "inStock": true, "distanceKm": 1.23, "relevanceScore": 115,
   *         "phone": "+263242123456", "whatsapp": "+263772000000",
   *         "isOpen24h": false, "openingTime": "08:00", "closingTime": "20:00"
   *       }
   *     ]
   *   }
   * }
   *
   * ── Example fallback response (no results) ────────────────────────────────
   * {
   *   "data": {
   *     "totalFound": 0,
   *     "parsedQuery": { "original": "amoxicillin 500mg", ... },
   *     "results": [],
   *     "suggestions": [
   *       { "drugId": "...", "drugName": "Amoxicillin", "category": "Antibiotic", "matchReason": "name" }
   *     ],
   *     "outOfStockNearbyCount": 3
   *   }
   * }
   */
  /**
   * POST /api/v1/search/multi
   *
   * Multi-drug search — finds pharmacies that stock ALL (or most) of the listed drugs.
   * Results are sorted by match count DESC then distance ASC.
   *
   * Example request:
   * POST /api/v1/search/multi
   * { "drugs": ["amoxicillin", "metformin"], "lat": -17.8292, "lng": 31.0522, "radius": 10 }
   */
  @Post('multi')
  @ApiOperation({
    summary: 'Multi-drug search — find pharmacies stocking multiple drugs at once',
    description:
      'Accepts a list of drug names and returns pharmacy branches grouped by how many ' +
      'of the requested drugs they stock. Fully-stocked branches appear first.',
  })
  searchMulti(@Body() dto: SearchMultiDrugDto) {
    return this.searchService.findMultiple({
      drugs:  dto.drugs,
      lat:    dto.lat,
      lng:    dto.lng,
      radius: dto.radius,
    });
  }

  /**
   * GET /api/v1/search/autocomplete?q=para&limit=8
   *
   * Fast drug-name autocomplete — matches against drug names AND aliases.
   * No geo-filtering; purely a catalogue lookup.
   * Returns at most 20 results sorted A-Z.
   */
  @Get('autocomplete')
  @ApiOperation({ summary: 'Drug name autocomplete (name + alias matching)' })
  autocomplete(
    @Query('q') q: string,
    @Query('limit') limit?: string,
  ) {
    if (!q || q.trim().length < 2) return [];
    return this.searchService.autocomplete(
      q.trim(),
      limit ? Math.min(parseInt(limit, 10) || 8, 20) : 8,
    );
  }

  @Get()
  @UseGuards(OptionalJwtGuard)
  @ApiBearerAuth('jwt')
  @ApiOperation({
    summary: 'Search for a drug and get nearby pharmacies with it in stock',
    description:
      'Returns up to 20 ranked PharmacyBranch results within `radius` km (default 10).\n\n' +
      'Queries are parsed intelligently: strength and form hints are extracted automatically ' +
      '("amoxicillin 500mg capsules"), and brand names / aliases are resolved ' +
      '("Flagyl" → Metronidazole, "Panadol" → Paracetamol).\n\n' +
      'When no results are found the response includes `suggestions` (matching drugs in the system) ' +
      'and `outOfStockNearbyCount` (nearby pharmacies that carry it but are currently out of stock).\n\n' +
      'Authenticated requests automatically save the search to the user\'s history.',
  })
  search(
    @Query() dto: SearchDrugDto,
    @Request() req: { user?: { id: string } },
  ) {
    return this.searchService.findNearby(dto, req.user?.id);
  }
}
