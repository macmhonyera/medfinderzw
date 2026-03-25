import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LocationService } from '../location/location.service';
import { SearchDrugDto, SearchSortBy } from './dto/search-drug.dto';
import { parseQuery, ParsedQuery } from './utils/query-parser.util';
import { scoreRow, ScoringContext, RELEVANCE_SCORE } from './utils/result-scorer.util';

// ─── Public response types ────────────────────────────────────────────────────

/**
 * A single pharmacy branch result enriched with drug, stock, and distance data.
 *
 * Example response item:
 * {
 *   "branchId": "cuid...",
 *   "branchName": "Avenues Rx",
 *   "address": "14 Baines Ave",
 *   "city": "Harare",
 *   "phone": "+263242123456",
 *   "whatsapp": "+263772000000",
 *   "isOpen24h": false,
 *   "openingTime": "08:00",
 *   "closingTime": "20:00",
 *   "isVerified": true,
 *   "pharmacyId": "cuid...",
 *   "pharmacyName": "Avenues Pharmacy",
 *   "drugId": "cuid...",
 *   "drugName": "Amoxicillin",
 *   "category": "Antibiotic",
 *   "aliasNames": ["Amoxil"],
 *   "requiresPrescription": false,
 *   "isControlled": false,
 *   "inventoryItemId": "cuid...",
 *   "brandName": "Amoxil",
 *   "form": "CAPSULE",
 *   "strength": "500mg",
 *   "packSize": 21,
 *   "unit": "caps",
 *   "pricePerPack": "4.50",
 *   "pricePerUnit": "0.21",
 *   "quantityPacks": 12,
 *   "inStock": true,
 *   "distanceKm": 1.23,
 *   "relevanceScore": 115
 * }
 */
export interface DrugSearchResult {
  // Branch
  branchId: string;
  branchName: string;
  address: string;
  suburb: string | null;
  city: string;
  latitude: number;
  longitude: number;
  phone: string;
  whatsapp: string | null;
  openingTime: string;
  closingTime: string;
  isOpen24h: boolean;
  isVerified: boolean;
  // Parent pharmacy
  pharmacyId: string;
  pharmacyName: string;
  // Drug
  drugId: string;
  drugName: string;
  category: string;
  aliasNames: string[];
  requiresPrescription: boolean;
  isControlled: boolean;
  // Inventory
  inventoryItemId: string;
  brandName: string | null;
  form: string;
  strength: string;
  packSize: number;
  unit: string;
  pricePerPack: string;    // Decimal serialised as string
  pricePerUnit: string | null;
  quantityPacks: number;
  inStock: boolean;
  // Payment & insurance
  paymentMethods:      string[];
  acceptedMedicalAids: string[];
  // Computed
  distanceKm: number;
  relevanceScore: number;
}

/**
 * A drug name suggestion returned in the fallback path when no geo results exist.
 * Tells the client: "This drug is in our system — no pharmacy near you stocks it."
 */
export interface DrugSuggestion {
  drugId: string;
  drugName: string;
  category: string;
  /**
   * Why this drug was suggested:
   * - `name`     → query matched Drug.name
   * - `alias`    → query matched a DrugAlias (e.g. "Flagyl" → Metronidazole)
   * - `category` → query matched the drug's category (e.g. "cough" → antihistamines)
   */
  matchReason: 'name' | 'alias' | 'category';
}

export interface SearchResponse {
  results: DrugSearchResult[];
  totalFound: number;
  /** Echoes back the parsed interpretation of the query for client display / debugging. */
  parsedQuery: {
    original: string;
    namePart: string;
    strengthHint: string | null;
    formHint: string | null;
  };
  /**
   * Present only when `results` is empty.
   * Lists drugs in the system that matched the query so the client can prompt:
   * "We know this drug — no pharmacy near you has it right now."
   */
  suggestions?: DrugSuggestion[];
  /**
   * Present only when `results` is empty AND `inStockOnly` was true.
   * The count of inventory items within the search radius that match the query
   * but are currently out of stock.
   * Client can use this to show: "3 pharmacies nearby carry this but are out of stock."
   */
  outOfStockNearbyCount?: number;
}

// ─── Multi-drug search types ─────────────────────────────────────────────────

/** One pharmacy branch result for a multi-drug search. */
export interface MultiDrugBranchResult {
  branchId:    string;
  branchName:  string;
  pharmacyId:  string;
  pharmacyName: string;
  address:     string;
  suburb:      string | null;
  city:        string;
  latitude:    number;
  longitude:   number;
  phone:       string;
  whatsapp:    string | null;
  openingTime: string;
  closingTime: string;
  isOpen24h:   boolean;
  isVerified:  boolean;
  paymentMethods:      string[];
  acceptedMedicalAids: string[];
  distanceKm:  number;
  /** Drug inventory rows found at this branch (one per matched drug query). */
  matchedDrugs:   DrugSearchResult[];
  /** Drug query terms that returned no results at this branch. */
  missingDrugs:   string[];
  matchCount:     number;
  totalRequested: number;
}

export interface MultiDrugSearchResponse {
  results:             MultiDrugBranchResult[];
  fullyStockedCount:   number;
  requestedDrugs:      string[];
}

// ─── Internal SQL row type ────────────────────────────────────────────────────

/** Raw shape of each row returned by fetchCandidates (before scoring). */
interface RawRow {
  branchId: string;
  branchName: string;
  address: string;
  suburb: string | null;
  city: string;
  latitude: number;
  longitude: number;
  phone: string;
  whatsapp: string | null;
  openingTime: string;
  closingTime: string;
  isOpen24h: boolean;
  isVerified: boolean;
  pharmacyId: string;
  pharmacyName: string;
  drugId: string;
  drugName: string;
  category: string;
  requiresPrescription: boolean;
  isControlled: boolean;
  inventoryItemId: string;
  brandName: string | null;
  form: string;
  strength: string;
  packSize: number;
  unit: string;
  pricePerPack: string;
  pricePerUnit: string | null;
  quantityPacks: number;
  inStock: boolean;
  paymentMethods:      string[];
  acceptedMedicalAids: string[];
  distanceKm: number;
  /** Pipe-delimited alias names from STRING_AGG, e.g. "Panadol|Calpol" */
  aliasNamesRaw: string | null;
}

type BoundingBox = ReturnType<LocationService['boundingBox']>;

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * SearchService — intelligent two-phase drug search.
 *
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │  Phase 1 — SQL geo-search                                               │
 * │  • CTE resolves matching Drug IDs from name, active aliases, category  │
 * │  • Haversine distance with cheap bounding-box pre-filter               │
 * │  • STRING_AGG returns all alias names for each row (needed by scorer)  │
 * │  • Returns up to 100 candidates sorted by distance                     │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │  Phase 2 — TypeScript scoring & filtering                               │
 * │  • parseQuery() extracts namePart, strengthHint, formHint from query   │
 * │  • scoreRow() assigns each candidate a tiered relevance score          │
 * │    (EXACT_DRUG 100 → EXACT_ALIAS 90 → PREFIX → CONTAINS → WORD →      │
 * │     CATEGORY 30) plus strength (+15) and form (+10) bonuses            │
 * │  • Zero-score rows are excluded                                         │
 * │  • Optional hard form filter from DTO                                  │
 * │  • Sorted by the user's requested strategy                              │
 * │  • Capped at 20 results                                                 │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │  Fallback (zero results)                                                │
 * │  • getDrugSuggestions() finds matching drugs without geo constraints    │
 * │  • If inStockOnly was true, a second pass counts nearby OOS items       │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │  Analytics (fire-and-forget)                                            │
 * │  • Every search → SearchRequest (analytics)                            │
 * │  • Authenticated searches → SearchHistory (user's personal history)    │
 * └─────────────────────────────────────────────────────────────────────────┘
 */
@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly location: LocationService,
  ) {}

  // ── Public entry point ─────────────────────────────────────────────────────

  async findNearby(dto: SearchDrugDto, userId?: string): Promise<SearchResponse> {
    const {
      query,
      lat,
      lng,
      radius = 10,
      city,
      sortBy   = SearchSortBy.RELEVANCE,
      inStockOnly = true,
      form,
      strength,
    } = dto;

    // ── Step 1: parse query ────────────────────────────────────────────────
    const parsed = parseQuery(query);

    // DTO-level form/strength take precedence over what was parsed from the query text
    const effectiveForm     = form     ?? parsed.formHint     ?? null;
    const effectiveStrength = strength ?? parsed.strengthHint ?? null;

    // Use namePart for SQL ILIKE; fall back to full query if parsing stripped everything
    const namePart  = parsed.namePart || query;
    const likeQuery = `%${namePart}%`;
    const box       = this.location.boundingBox(lat, lng, radius);
    const t0        = Date.now();

    const scoringCtx: ScoringContext = {
      namePartLower: namePart.toLowerCase(),
      strengthHint:  effectiveStrength,
      formHint:      effectiveForm,
      words:         parsed.words,
    };

    // ── Step 2: SQL geo-search (Phase 1) ───────────────────────────────────
    const rawRows = await this.fetchCandidates({ likeQuery, lat, lng, box, radius, inStockOnly });
    const responseTimeMs = Date.now() - t0;

    this.logger.debug(
      `Search "${query}" @ (${lat},${lng}) r=${radius}km ` +
      `[inStock=${inStockOnly}] → ${rawRows.length} SQL candidates [${responseTimeMs}ms]`,
    );

    // ── Step 3: TypeScript scoring (Phase 2) ───────────────────────────────
    const scoredRows: DrugSearchResult[] = rawRows
      .map((row): DrugSearchResult | null => {
        const aliasNames      = parseAliasNames(row.aliasNamesRaw);
        const relevanceScore  = scoreRow(
          { drugName: row.drugName, aliasNames, category: row.category, form: row.form, strength: row.strength },
          scoringCtx,
        );
        if (relevanceScore === RELEVANCE_SCORE.NO_MATCH) return null;
        return buildResult(row, aliasNames, relevanceScore);
      })
      .filter((r): r is DrugSearchResult => r !== null);

    // ── Step 4: hard form filter (DTO-level only — not applied to parsed hints) ──
    const formFiltered = form
      ? scoredRows.filter((r) => r.form.toUpperCase() === String(form).toUpperCase())
      : scoredRows;

    // ── Step 5: sort and cap ───────────────────────────────────────────────
    const sorted  = this.sortResults(formFiltered, sortBy);
    const results = sorted.slice(0, 20);

    // ── Step 6: fallbacks when zero results ────────────────────────────────
    let suggestions:          DrugSuggestion[] | undefined;
    let outOfStockNearbyCount: number | undefined;

    if (results.length === 0) {
      // Run both fallback queries in parallel to minimise latency
      const [drugSuggestions, oosCount] = await Promise.all([
        this.getDrugSuggestions(namePart),
        inStockOnly
          ? this.countOutOfStockNearby({ likeQuery, lat, lng, box, radius, scoringCtx })
          : Promise.resolve(0),
      ]);

      if (drugSuggestions.length > 0) suggestions = drugSuggestions;
      if (oosCount > 0) outOfStockNearbyCount = oosCount;
    }

    // ── Step 7: persist analytics (fire-and-forget) ────────────────────────
    this.persistSearchEvent({ query, lat, lng, radius, city, resultCount: results.length, responseTimeMs, userId })
      .catch((err) => this.logger.warn(`Failed to persist search event: ${err.message}`));

    return {
      results,
      totalFound: results.length,
      parsedQuery: {
        original:     query,
        namePart:     parsed.namePart,
        strengthHint: parsed.strengthHint,
        formHint:     parsed.formHint ? String(parsed.formHint) : null,
      },
      ...(suggestions           && { suggestions }),
      ...(outOfStockNearbyCount && { outOfStockNearbyCount }),
    };
  }

  // ── Private: SQL fetchers ──────────────────────────────────────────────────

  /**
   * Fetches geo-filtered candidate rows from PostgreSQL.
   *
   * The CTE `resolved`:
   *   - Finds Drug IDs matching the query via ILIKE on name, alias, or category.
   *   - Uses STRING_AGG to return alias names as a pipe-delimited string so the
   *     TypeScript scorer can do exact/prefix/contains comparisons per row.
   *
   * The main SELECT:
   *   - Bounding-box WHERE clause uses the (latitude, longitude) index cheaply.
   *   - Haversine trig runs only on the filtered subset.
   *   - Outer SELECT discards rows beyond `radius` km.
   *   - Optionally restricts to i."inStock" = true via the `stockFilter` fragment.
   *   - Returns up to 100 rows sorted by distance (Phase 2 re-sorts by score).
   */
  private async fetchCandidates(params: {
    likeQuery: string;
    lat: number;
    lng: number;
    box: BoundingBox;
    radius: number;
    inStockOnly: boolean;
  }): Promise<RawRow[]> {
    const { likeQuery, lat, lng, box, radius, inStockOnly } = params;
    const stockFilter = inStockOnly
      ? Prisma.sql`AND i."inStock" = true`
      : Prisma.sql``;

    return this.prisma.$queryRaw<RawRow[]>(
      Prisma.sql`
        WITH resolved AS (
          -- Resolve matching drug IDs and aggregate all active alias names.
          -- Searching category supports "cough syrup" → cough-category drugs.
          SELECT
            d.id                                    AS "drugId",
            d.category,
            STRING_AGG(DISTINCT da.name, '|')       AS "aliasNamesRaw"
          FROM   "Drug" d
          LEFT   JOIN "DrugAlias" da
                 ON  da."drugId"   = d.id
                 AND da."isActive" = true
          WHERE  (
              d.name     ILIKE ${likeQuery}
              OR da.name ILIKE ${likeQuery}
              OR d.category ILIKE ${likeQuery}
            )
          GROUP BY d.id, d.category
        )
        SELECT *
        FROM (
          SELECT
            pb.id                           AS "branchId",
            pb.name                         AS "branchName",
            pb.address,
            pb.suburb,
            pb.city,
            pb.latitude,
            pb.longitude,
            pb.phone,
            pb.whatsapp,
            pb."openingTime",
            pb."closingTime",
            pb."isOpen24h",
            pb."isVerified",
            pb."paymentMethods",
            pb."acceptedMedicalAids",
            ph.id                           AS "pharmacyId",
            ph.name                         AS "pharmacyName",
            d.id                            AS "drugId",
            d.name                          AS "drugName",
            r.category,
            d."requiresPrescription",
            d."isControlled",
            i.id                            AS "inventoryItemId",
            i."brandName",
            i.form::text,
            i.strength,
            i."packSize",
            i.unit,
            i."pricePerPack"::text          AS "pricePerPack",
            i."pricePerUnit"::text          AS "pricePerUnit",
            i."quantityPacks",
            i."inStock",
            r."aliasNamesRaw",
            ROUND(
              (6371 * acos(
                LEAST(1.0,
                  cos(radians(${lat})) * cos(radians(pb.latitude))
                    * cos(radians(pb.longitude) - radians(${lng}))
                  + sin(radians(${lat})) * sin(radians(pb.latitude))
                )
              ))::numeric,
              2
            )::float8                       AS "distanceKm"
          FROM   "PharmacyBranch"  pb
          JOIN   "Pharmacy"        ph ON ph.id = pb."pharmacyId"
          JOIN   "InventoryItem"   i  ON i."branchId" = pb.id
          JOIN   "Drug"            d  ON d.id = i."drugId"
          JOIN   resolved          r  ON r."drugId" = d.id
          WHERE
            pb."isActive"  = true
            AND ph."isActive" = true
            AND i."isActive"  = true
            ${stockFilter}
            AND pb.latitude  BETWEEN ${box.minLat} AND ${box.maxLat}
            AND pb.longitude BETWEEN ${box.minLng} AND ${box.maxLng}
        ) sub
        WHERE  sub."distanceKm" <= ${radius}
        ORDER  BY sub."distanceKm" ASC
        LIMIT  100
      `,
    );
  }

  /**
   * Counts out-of-stock nearby items matching the query.
   * Only called in the fallback path (zero in-stock results) to populate
   * `outOfStockNearbyCount` in the response.
   *
   * Re-runs fetchCandidates without the in-stock filter, scores the rows,
   * and counts those where inStock = false.
   */
  private async countOutOfStockNearby(params: {
    likeQuery: string;
    lat: number;
    lng: number;
    box: BoundingBox;
    radius: number;
    scoringCtx: ScoringContext;
  }): Promise<number> {
    const { likeQuery, lat, lng, box, radius, scoringCtx } = params;
    const allRows = await this.fetchCandidates({ likeQuery, lat, lng, box, radius, inStockOnly: false });
    return allRows.filter((row) => {
      if (row.inStock) return false; // already counted in the main results (or would have been)
      const aliasNames = parseAliasNames(row.aliasNamesRaw);
      const score = scoreRow(
        { drugName: row.drugName, aliasNames, category: row.category, form: row.form, strength: row.strength },
        scoringCtx,
      );
      return score > RELEVANCE_SCORE.NO_MATCH;
    }).length;
  }

  // ── Private: drug suggestions fallback ────────────────────────────────────

  /**
   * Returns up to 5 drug name suggestions when no geo results were found.
   *
   * Queries without any radius constraint, so the user knows the drug exists
   * in the system even if no local pharmacy currently carries it.
   *
   * Edge cases:
   *   "cough syrup" → namePart="cough" → drugs in Cough & Cold category
   *   "Panado"      → alias match → suggests Paracetamol
   *   "xyz999"      → no matches → returns empty array (caller omits suggestions)
   */
  private async getDrugSuggestions(namePart: string): Promise<DrugSuggestion[]> {
    const likeQuery = `%${namePart}%`;

    const rows = await this.prisma.$queryRaw<
      Array<{ drugId: string; drugName: string; category: string; matchType: string }>
    >(
      Prisma.sql`
        WITH matching AS (
          SELECT DISTINCT d.id AS "drugId"
          FROM   "Drug" d
          LEFT   JOIN "DrugAlias" da ON da."drugId" = d.id AND da."isActive" = true
          WHERE  (
              d.name     ILIKE ${likeQuery}
              OR da.name ILIKE ${likeQuery}
              OR d.category ILIKE ${likeQuery}
            )
        )
        SELECT
          d.id        AS "drugId",
          d.name      AS "drugName",
          d.category,
          CASE
            WHEN d.name ILIKE ${likeQuery} THEN 'name'
            WHEN EXISTS (
              SELECT 1 FROM "DrugAlias" da2
              WHERE  da2."drugId" = d.id AND da2."isActive" = true
                AND  da2.name ILIKE ${likeQuery}
            ) THEN 'alias'
            ELSE 'category'
          END         AS "matchType"
        FROM  "Drug" d
        JOIN  matching ON matching."drugId" = d.id
        ORDER BY
          CASE
            WHEN d.name ILIKE ${likeQuery} THEN 0
            WHEN EXISTS (
              SELECT 1 FROM "DrugAlias" da2
              WHERE  da2."drugId" = d.id AND da2."isActive" = true
                AND  da2.name ILIKE ${likeQuery}
            ) THEN 1
            ELSE 2
          END,
          d.name ASC
        LIMIT 5
      `,
    );

    return rows.map((r) => ({
      drugId:      r.drugId,
      drugName:    r.drugName,
      category:    r.category,
      matchReason: r.matchType as DrugSuggestion['matchReason'],
    }));
  }

  // ── Private: sorting ───────────────────────────────────────────────────────

  /**
   * Sorts the scored result set according to the user's requested strategy.
   *
   * Strategy      Primary key             Tiebreaker
   * ──────────    ─────────────────────   ─────────────────────
   * RELEVANCE     relevanceScore DESC     distanceKm ASC
   * DISTANCE      distanceKm ASC          relevanceScore DESC
   * PRICE         pricePerPack ASC (USD)  distanceKm ASC
   * NAME          drugName ASC (A-Z)      distanceKm ASC
   */
  private sortResults(results: DrugSearchResult[], sortBy: SearchSortBy): DrugSearchResult[] {
    return [...results].sort((a, b) => {
      switch (sortBy) {
        case SearchSortBy.DISTANCE:
          return a.distanceKm - b.distanceKm || b.relevanceScore - a.relevanceScore;

        case SearchSortBy.PRICE:
          return (
            parseFloat(a.pricePerPack) - parseFloat(b.pricePerPack) ||
            a.distanceKm - b.distanceKm
          );

        case SearchSortBy.NAME:
          return a.drugName.localeCompare(b.drugName) || a.distanceKm - b.distanceKm;

        case SearchSortBy.RELEVANCE:
        default:
          return b.relevanceScore - a.relevanceScore || a.distanceKm - b.distanceKm;
      }
    });
  }

  // ── Multi-drug search ──────────────────────────────────────────────────────

  /**
   * Searches for multiple drugs at once and groups results by pharmacy branch.
   * Returns branches that stock ANY of the requested drugs, sorted by how many
   * they stock (fully-stocked branches first) then by distance.
   */
  async findMultiple(params: {
    drugs: string[];
    lat: number;
    lng: number;
    radius?: number;
  }): Promise<MultiDrugSearchResponse> {
    const { drugs, lat, lng, radius = 10 } = params;
    const box = this.location.boundingBox(lat, lng, radius);

    // Run all drug searches in parallel
    const perDrugRows = await Promise.all(
      drugs.map(async (drug) => {
        const likeQuery  = `%${drug.trim()}%`;
        const raw = await this.fetchCandidates({ likeQuery, lat, lng, box, radius, inStockOnly: true });

        const parsed     = parseQuery(drug);
        const scoringCtx: ScoringContext = {
          namePartLower: (parsed.namePart || drug).toLowerCase(),
          strengthHint:  parsed.strengthHint,
          formHint:      parsed.formHint,
          words:         parsed.words,
        };

        // Score and filter rows
        const scored = raw
          .map((row): DrugSearchResult | null => {
            const aliasNames     = parseAliasNames(row.aliasNamesRaw);
            const relevanceScore = scoreRow(
              { drugName: row.drugName, aliasNames, category: row.category, form: row.form, strength: row.strength },
              scoringCtx,
            );
            if (relevanceScore === RELEVANCE_SCORE.NO_MATCH) return null;
            return buildResult(row, aliasNames, relevanceScore);
          })
          .filter((r): r is DrugSearchResult => r !== null);

        // Keep only the best result per branch for this drug
        const bestPerBranch = new Map<string, DrugSearchResult>();
        for (const r of scored) {
          const existing = bestPerBranch.get(r.branchId);
          if (!existing || r.relevanceScore > existing.relevanceScore) {
            bestPerBranch.set(r.branchId, r);
          }
        }

        return { drug: drug.trim(), results: bestPerBranch };
      }),
    );

    // Aggregate by branch
    const branchMap = new Map<string, {
      meta: DrugSearchResult;
      matchedDrugs: DrugSearchResult[];
      foundDrugs: Set<string>;
    }>();

    for (const { drug, results } of perDrugRows) {
      for (const [branchId, result] of results) {
        if (!branchMap.has(branchId)) {
          branchMap.set(branchId, { meta: result, matchedDrugs: [], foundDrugs: new Set() });
        }
        const entry = branchMap.get(branchId)!;
        if (!entry.foundDrugs.has(drug)) {
          entry.foundDrugs.add(drug);
          entry.matchedDrugs.push(result);
        }
      }
    }

    const drugList = drugs.map((d) => d.trim());

    const results: MultiDrugBranchResult[] = Array.from(branchMap.values())
      .map(({ meta, matchedDrugs, foundDrugs }) => {
        const missingDrugs = drugList.filter((d) => !foundDrugs.has(d));
        return {
          branchId:    meta.branchId,
          branchName:  meta.branchName,
          pharmacyId:  meta.pharmacyId,
          pharmacyName: meta.pharmacyName,
          address:     meta.address,
          suburb:      meta.suburb,
          city:        meta.city,
          latitude:    meta.latitude,
          longitude:   meta.longitude,
          phone:       meta.phone,
          whatsapp:    meta.whatsapp,
          openingTime: meta.openingTime,
          closingTime: meta.closingTime,
          isOpen24h:   meta.isOpen24h,
          isVerified:  meta.isVerified,
          paymentMethods:      meta.paymentMethods,
          acceptedMedicalAids: meta.acceptedMedicalAids,
          distanceKm:  meta.distanceKm,
          matchedDrugs,
          missingDrugs,
          matchCount:     foundDrugs.size,
          totalRequested: drugList.length,
        };
      })
      .sort((a, b) => b.matchCount - a.matchCount || a.distanceKm - b.distanceKm);

    return {
      results,
      fullyStockedCount: results.filter((r) => r.missingDrugs.length === 0).length,
      requestedDrugs: drugList,
    };
  }

  // ── Autocomplete ───────────────────────────────────────────────────────────

  /**
   * Lightweight drug-name autocomplete — no geo-filtering, just name/alias matching.
   * Returns up to `limit` results (default 8) sorted by match quality then A-Z.
   * Each result identifies whether the matched token is the primary drug name or an alias.
   */
  async autocomplete(
    query: string,
    limit = 8,
  ): Promise<{ drugId: string; name: string; category: string; aliasOf: string | null }[]> {
    const q = `%${query.trim()}%`;
    const n = Math.min(limit, 20);

    return this.prisma.$queryRaw<
      Array<{ drugId: string; name: string; category: string; aliasOf: string | null }>
    >(
      Prisma.sql`
        SELECT d.id AS "drugId", d.name, d.category, NULL::text AS "aliasOf"
        FROM   "Drug" d
        WHERE  d.name ILIKE ${q}
        UNION
        SELECT d.id AS "drugId", da.name, d.category, d.name AS "aliasOf"
        FROM   "DrugAlias" da
        JOIN   "Drug" d ON d.id = da."drugId"
        WHERE  da."isActive" = true AND da.name ILIKE ${q}
        ORDER  BY name ASC
        LIMIT  ${n}
      `,
    );
  }

  // ── Private: analytics ─────────────────────────────────────────────────────

  private async persistSearchEvent(params: {
    query: string;
    lat: number;
    lng: number;
    radius: number;
    city?: string;
    resultCount: number;
    responseTimeMs: number;
    userId?: string;
  }): Promise<void> {
    const { query, lat, lng, radius, city, resultCount, responseTimeMs, userId } = params;

    await this.prisma.searchRequest.create({
      data: { query, lat, lng, radiusKm: radius, resultCount, responseTimeMs, userId: userId ?? null },
    });

    if (userId) {
      await this.prisma.searchHistory.create({
        data: { userId, query, lat, lng, city: city ?? null, resultCount },
      });
    }
  }
}

// ─── Module-level helpers ─────────────────────────────────────────────────────

/**
 * Parses the pipe-delimited alias string produced by STRING_AGG.
 *
 * @example parseAliasNames("Panadol|Calpol") → ["Panadol", "Calpol"]
 * @example parseAliasNames(null)             → []
 */
function parseAliasNames(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split('|').map((s) => s.trim()).filter(Boolean);
}

/** Maps a raw SQL row + derived fields into the public DrugSearchResult shape. */
function buildResult(row: RawRow, aliasNames: string[], relevanceScore: number): DrugSearchResult {
  return {
    branchId:            row.branchId,
    branchName:          row.branchName,
    address:             row.address,
    suburb:              row.suburb,
    city:                row.city,
    latitude:            row.latitude,
    longitude:           row.longitude,
    phone:               row.phone,
    whatsapp:            row.whatsapp,
    openingTime:         row.openingTime,
    closingTime:         row.closingTime,
    isOpen24h:           row.isOpen24h,
    isVerified:          row.isVerified,
    pharmacyId:          row.pharmacyId,
    pharmacyName:        row.pharmacyName,
    drugId:              row.drugId,
    drugName:            row.drugName,
    category:            row.category,
    aliasNames,
    requiresPrescription: row.requiresPrescription,
    isControlled:        row.isControlled,
    inventoryItemId:     row.inventoryItemId,
    brandName:           row.brandName,
    form:                row.form,
    strength:            row.strength,
    packSize:            row.packSize,
    unit:                row.unit,
    pricePerPack:        row.pricePerPack,
    pricePerUnit:        row.pricePerUnit,
    quantityPacks:       row.quantityPacks,
    inStock:             row.inStock,
    paymentMethods:      row.paymentMethods      ?? [],
    acceptedMedicalAids: row.acceptedMedicalAids ?? [],
    distanceKm:          row.distanceKm,
    relevanceScore,
  };
}
