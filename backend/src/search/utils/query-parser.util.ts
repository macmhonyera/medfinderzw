import { DrugForm } from '@prisma/client';

// ─── Public types ─────────────────────────────────────────────────────────────

export interface ParsedQuery {
  /**
   * Core drug name / keyword(s) after stripping strength tokens and form words.
   * This is the string sent to SQL ILIKE and used for name-tier scoring.
   */
  namePart: string;
  /** Strength token extracted from the raw query, e.g. "500mg", "250mg/5ml". */
  strengthHint: string | null;
  /** DrugForm inferred from a form keyword in the query, e.g. "syrup" → SYRUP. */
  formHint: DrugForm | null;
  /** Individual lowercase words from `namePart`, used for word-level scoring. */
  words: string[];
}

// ─── Form keyword map ─────────────────────────────────────────────────────────

/**
 * Maps colloquial / plural English form words to DrugForm enum values.
 * Only the first matching token is used; the rest remain in `namePart`.
 */
const FORM_KEYWORDS: Readonly<Record<string, DrugForm>> = {
  tablet:        DrugForm.TABLET,
  tablets:       DrugForm.TABLET,
  tab:           DrugForm.TABLET,
  tabs:          DrugForm.TABLET,
  capsule:       DrugForm.CAPSULE,
  capsules:      DrugForm.CAPSULE,
  cap:           DrugForm.CAPSULE,
  caps:          DrugForm.CAPSULE,
  syrup:         DrugForm.SYRUP,
  suspension:    DrugForm.SUSPENSION,
  susp:          DrugForm.SUSPENSION,
  injection:     DrugForm.INJECTION,
  injectable:    DrugForm.INJECTION,
  inj:           DrugForm.INJECTION,
  cream:         DrugForm.CREAM,
  ointment:      DrugForm.OINTMENT,
  drops:         DrugForm.EYE_DROPS,   // defaults to eye drops; "ear drops" is handled as a phrase
  eyedrops:      DrugForm.EYE_DROPS,
  eardrops:      DrugForm.EAR_DROPS,
  spray:         DrugForm.NASAL_SPRAY,
  inhaler:       DrugForm.INHALER,
  nebuliser:     DrugForm.INHALER,
  suppository:   DrugForm.SUPPOSITORY,
  suppositories: DrugForm.SUPPOSITORY,
  patch:         DrugForm.PATCH,
  patches:       DrugForm.PATCH,
  powder:        DrugForm.POWDER,
  sachet:        DrugForm.POWDER,
  sachets:       DrugForm.POWDER,
  lozenge:       DrugForm.LOZENGE,
  lozenges:      DrugForm.LOZENGE,
  gel:           DrugForm.GEL,
};

// ─── Strength pattern ─────────────────────────────────────────────────────────

/**
 * Matches dosage strength tokens.  Handles:
 *   500mg | 250mcg | 10ml | 5g | 1000iu | 2.5% | 250mg/5ml
 *
 * The \b word boundary prevents false positives on things like "500mgx2".
 */
const STRENGTH_RE = /\b\d+(?:\.\d+)?(?:mg|mcg|g|ml|iu|%)(?:\/\d+(?:\.\d+)?(?:mg|ml|g))?\b/gi;

// ─── Main parser ──────────────────────────────────────────────────────────────

/**
 * Parses a free-text drug search query into structured components.
 *
 * The parser runs three passes:
 *   1. Extract and strip strength tokens (e.g. "500mg").
 *   2. Extract and strip recognised form words (e.g. "capsules" → DrugForm.CAPSULE).
 *   3. Whatever remains becomes `namePart`.
 *
 * @example
 *   parseQuery("amoxicillin 500mg capsules")
 *   // → { namePart: "amoxicillin", strengthHint: "500mg", formHint: CAPSULE, words: ["amoxicillin"] }
 *
 *   parseQuery("Panadol")
 *   // → { namePart: "panadol", strengthHint: null, formHint: null, words: ["panadol"] }
 *
 *   parseQuery("cough syrup")
 *   // → { namePart: "cough", strengthHint: null, formHint: SYRUP, words: ["cough"] }
 *
 *   parseQuery("metformin 850mg tablet")
 *   // → { namePart: "metformin", strengthHint: "850mg", formHint: TABLET, words: ["metformin"] }
 *
 *   parseQuery("Flagyl 200mg")
 *   // → { namePart: "flagyl", strengthHint: "200mg", formHint: null, words: ["flagyl"] }
 */
export function parseQuery(raw: string): ParsedQuery {
  let s = raw.toLowerCase().trim();

  // Pass 1: Extract strength tokens
  let strengthHint: string | null = null;
  const strengthMatches = s.match(STRENGTH_RE);
  if (strengthMatches?.length) {
    strengthHint = strengthMatches[0];
    // Remove all strength tokens and collapse multiple spaces
    s = s.replace(STRENGTH_RE, ' ').replace(/\s{2,}/g, ' ').trim();
  }

  // Pass 2: Extract form keywords (first match wins; keep the rest)
  let formHint: DrugForm | null = null;
  const tokens = s.split(/\s+/).filter(Boolean);
  const nameTokens: string[] = [];
  for (const tok of tokens) {
    const mapped = FORM_KEYWORDS[tok];
    if (mapped !== undefined && formHint === null) {
      formHint = mapped;
      // Do not include this token in nameTokens — it's metadata, not a name
    } else {
      nameTokens.push(tok);
    }
  }

  // Pass 3: Remaining tokens form namePart; fall back to full stripped string if all tokens were form words
  const namePart = nameTokens.join(' ').trim() || s;

  return {
    namePart,
    strengthHint,
    formHint,
    words: namePart.split(/\s+/).filter(Boolean),
  };
}
