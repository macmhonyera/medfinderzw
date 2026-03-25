// ─── MedFinderZW Design System ────────────────────────────────────────────────
// Single source of truth for all visual tokens.  Import from here everywhere
// instead of hard-coding values in component StyleSheets.

export const Colors = {
  // Brand
  primary:       '#0D9488', // teal-600
  primaryLight:  '#CCFBF1', // teal-100
  primaryDark:   '#0F766E', // teal-700
  primaryMuted:  '#F0FDFA', // teal-50

  // Surfaces
  background:    '#F8FAFC', // slate-50
  surface:       '#FFFFFF',
  surfaceHover:  '#F1F5F9', // slate-100

  // Text
  text:          '#0F172A', // slate-900
  textSecondary: '#475569', // slate-600
  textMuted:     '#94A3B8', // slate-400
  textInverse:   '#FFFFFF',

  // Borders
  border:        '#E2E8F0', // slate-200
  borderStrong:  '#CBD5E1', // slate-300
  borderFocus:   '#0D9488',

  // Semantic
  success:       '#10B981', // emerald-500
  successLight:  '#D1FAE5', // emerald-100
  successDark:   '#065F46',
  error:         '#EF4444', // red-500
  errorLight:    '#FEE2E2', // red-100
  errorDark:     '#991B1B',
  warning:       '#F59E0B', // amber-500
  warningLight:  '#FEF3C7', // amber-100
  warningDark:   '#92400E',
  info:          '#3B82F6', // blue-500
  infoLight:     '#DBEAFE', // blue-100
  infoDark:      '#1E40AF',

  // Utility
  overlay:       'rgba(15, 23, 42, 0.45)',
  shadow:        'rgba(15, 23, 42, 0.08)',
  borderLight:   '#F1F5F9', // slate-100 — subtle dividers
  skeleton:      '#E2E8F0', // slate-200 — skeleton loader base
} as const;

export const Spacing = {
  xxs: 2,
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
} as const;

export const Radius = {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  full: 999,
} as const;

export const FontSize = {
  xxl: 28,
  xl:  22,
  lg:  18,
  md:  16,
  sm:  14,
  xs:  12,
  xxs: 10,
} as const;

export const LineHeight = {
  xxl: 36,  // FontSize.xxl * 1.28
  xl:  30,  // FontSize.xl  * 1.36
  lg:  27,  // FontSize.lg  * 1.5
  md:  24,  // FontSize.md  * 1.5
  sm:  22,  // FontSize.sm  * 1.57
  xs:  18,  // FontSize.xs  * 1.5
  xxs: 16,  // FontSize.xxs * 1.6
} as const;

export const FontWeight = {
  regular:  '400' as const,
  medium:   '500' as const,
  semibold: '600' as const,
  bold:     '700' as const,
};

/** Platform-agnostic card elevation. Spread directly into a StyleSheet object. */
export const Shadow = {
  xs: {
    shadowColor:   Colors.shadow,
    shadowOffset:  { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius:  2,
    elevation:     1,
  },
  sm: {
    shadowColor:   Colors.shadow,
    shadowOffset:  { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius:  6,
    elevation:     3,
  },
  md: {
    shadowColor:   Colors.shadow,
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius:  12,
    elevation:     5,
  },
  lg: {
    shadowColor:   Colors.shadow,
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius:  20,
    elevation:     8,
  },
} as const;
