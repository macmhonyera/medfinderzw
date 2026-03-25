import type { DrugForm } from '@prisma/client';

// ─── Score tiers ──────────────────────────────────────────────────────────────
//
// The ladder reflects how well the user's intent maps onto the result:
//
//   EXACT    → user typed the exact drug or alias name
//   PREFIX   → user typed the beginning of a name (autocomplete-style)
//   CONTAINS → query appears somewhere inside the name
//   WORD     → individual query words intersect with name tokens
//   CATEGORY → no name match but the drug's category contains a query word
//   NO_MATCH → no semantic overlap — must be filtered out

export const RELEVANCE_SCORE = {
  EXACT_DRUG:     100,
  EXACT_ALIAS:     90,
  PREFIX_DRUG:     80,
  PREFIX_ALIAS:    75,
  CONTAINS_DRUG:   70,
  CONTAINS_ALIAS:  65,
  WORD_DRUG:       55,
  WORD_ALIAS:      50,
  CATEGORY_ONLY:   30,
  NO_MATCH:         0,
} as const;

/** Added when the result's strength exactly (or prefix-) matches the strengthHint. */
const BONUS_STRENGTH = 15;
/** Added when the result's form matches the formHint. */
const BONUS_FORM = 10;

// ─── Types ────────────────────────────────────────────────────────────────────

/** Everything the scorer needs from the parsed query. */
export interface ScoringContext {
  /** Lower-cased `namePart` from parseQuery(). */
  namePartLower: string;
  strengthHint: string | null;
  /** DrugForm enum value (or null) — can come from the DTO or the parsed query. */
  formHint: DrugForm | null;
  /** Individual lowercase words from `namePart`. */
  words: string[];
}

/** Subset of a raw search row that the scorer reads. */
export interface ScorableRow {
  drugName: string;
  /** Active alias names for this drug (from STRING_AGG). */
  aliasNames: string[];
  /** Drug category, e.g. "Antibiotic", "Cough & Cold". */
  category: string;
  /** DrugForm enum value serialised as a string (from Prisma raw query). */
  form: string;
  /** Dosage strength string, e.g. "500mg", "250mg/5ml". */
  strength: string;
}

// ─── Scorer ───────────────────────────────────────────────────────────────────

/**
 * Calculates the relevance score for a single search result row.
 *
 * Matching strategy (highest tier wins for the base score):
 *   1. Whole-namePart comparisons against drugName and aliases
 *      (exact → prefix → contains)
 *   2. Word-level: any individual word in the query hits a token in the name
 *   3. Category-level: query words appear in the drug's category string
 *
 * Bonuses are added on top for matching strength and/or form.
 *
 * @returns A non-negative integer; 0 (NO_MATCH) means the row should be excluded.
 */
export function scoreRow(row: ScorableRow, ctx: ScoringContext): number {
  const { namePartLower, strengthHint, formHint, words } = ctx;
  const drugLower  = row.drugName.toLowerCase();
  const aliases    = row.aliasNames.map((a) => a.toLowerCase());

  let score: number = RELEVANCE_SCORE.NO_MATCH;

  // ── Tiers 1–6: whole-namePart comparisons ──────────────────────────────────

  if (drugLower === namePartLower) {
    score = RELEVANCE_SCORE.EXACT_DRUG;
  } else if (aliases.includes(namePartLower)) {
    score = RELEVANCE_SCORE.EXACT_ALIAS;
  } else if (drugLower.startsWith(namePartLower)) {
    score = RELEVANCE_SCORE.PREFIX_DRUG;
  } else if (aliases.some((a) => a.startsWith(namePartLower))) {
    score = RELEVANCE_SCORE.PREFIX_ALIAS;
  } else if (drugLower.includes(namePartLower)) {
    score = RELEVANCE_SCORE.CONTAINS_DRUG;
  } else if (aliases.some((a) => a.includes(namePartLower))) {
    score = RELEVANCE_SCORE.CONTAINS_ALIAS;
  } else {
    // ── Tiers 7–8: word-level matching ─────────────────────────────────────
    // Check whether any individual query word appears in the drug name or aliases.
    // This handles multi-word drug names like "Artemether + Lumefantrine".
    const drugWords = drugLower.split(/\s+/);

    const hitsDrug = words.filter((w) =>
      drugWords.some((dw) => dw.includes(w) || w.includes(dw)),
    );

    if (hitsDrug.length > 0) {
      score = RELEVANCE_SCORE.WORD_DRUG;
    } else {
      const hitsAlias = words.filter((w) =>
        aliases.some((a) =>
          a.split(/\s+/).some((aw) => aw.includes(w) || w.includes(aw)),
        ),
      );

      if (hitsAlias.length > 0) {
        score = RELEVANCE_SCORE.WORD_ALIAS;
      } else {
        // ── Tier 9: category fallback ─────────────────────────────────────
        // Supports queries like "cough" matching drugs in "Cough & Cold" category.
        const catLower = row.category.toLowerCase();
        if (words.some((w) => catLower.includes(w))) {
          score = RELEVANCE_SCORE.CATEGORY_ONLY;
        }
      }
    }
  }

  // ── Bonuses ────────────────────────────────────────────────────────────────

  if (score > RELEVANCE_SCORE.NO_MATCH) {
    // Strength bonus — normalise both sides (remove spaces) before comparing
    if (strengthHint && row.strength) {
      const normResult = row.strength.toLowerCase().replace(/\s+/g, '');
      const normHint   = strengthHint.toLowerCase().replace(/\s+/g, '');
      // Prefix match also scores: "500" hint matches "500mg" strength
      if (normResult === normHint || normResult.startsWith(normHint)) {
        score += BONUS_STRENGTH;
      }
    }

    // Form bonus
    if (formHint && row.form) {
      if (row.form.toUpperCase() === String(formHint).toUpperCase()) {
        score += BONUS_FORM;
      }
    }
  }

  return score;
}
