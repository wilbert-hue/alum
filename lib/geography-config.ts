/**
 * U.S.-only geography hierarchy for this dashboard.
 * Parent `U.S.` with census regions as sub-geographies.
 */
export const US_CENSUS_REGIONS = [
  'Northeast',
  'Midwest',
  'South',
  'West',
] as const

/** Fallback when `geographyCountries` is not passed from loaded data */
export const DEFAULT_REGION_TO_COUNTRIES: Record<string, string[]> = {
  'U.S.': [...US_CENSUS_REGIONS],
}
