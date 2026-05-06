/**
 * Europe-only geography hierarchy for this dashboard.
 * Order matches stakeholder specification.
 */
export const EUROPE_COUNTRIES = [
  'Germany',
  'United Kingdom',
  'France',
  'Italy',
  'Spain',
  'Switzerland',
  'Netherlands',
  'Sweden',
  'Poland',
  'Rest of Europe',
] as const

/** Fallback when `geographyCountries` is not passed from loaded data */
export const DEFAULT_REGION_TO_COUNTRIES: Record<string, string[]> = {
  Europe: [...EUROPE_COUNTRIES],
}
