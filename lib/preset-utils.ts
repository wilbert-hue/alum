/**
 * Utility functions for Filter Presets
 * Handles dynamic calculation of top regions and segments
 */

import type { ComparisonData, DataRecord, FilterState } from './types'

/** Rank geographies by summed market value for a given year (value matrix only). */
function rankGeographiesByMarketValueForYear(
  records: DataRecord[],
  allowed: Set<string>,
  year: number,
  topN: number
): string[] {
  const geographyTotals = new Map<string, number>()
  records.forEach((record: DataRecord) => {
    const geography = record.geography
    if (geography === 'Global') return
    if (!allowed.has(geography)) return
    const value = record.time_series[year] || 0
    geographyTotals.set(geography, (geographyTotals.get(geography) || 0) + value)
  })
  return Array.from(geographyTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([g]) => g)
}

/** When geography is effectively “U.S. + census regions”, rank those subregions instead of a single parent row. */
function isUSSingleRegionHierarchy(data: ComparisonData): boolean {
  const regions = data.dimensions?.geographies?.regions || []
  const countries = data.dimensions?.geographies?.countries || {}
  return regions.length === 1 && regions[0] === 'U.S.' && Array.isArray(countries['U.S.']) && countries['U.S.'].length > 0
}

function usCensusRegionSet(data: ComparisonData): Set<string> {
  const children = data.dimensions.geographies.countries['U.S.'] || []
  return new Set(children)
}

/**
 * Country-level geography names from loaded data (children under regions).
 * Excludes regional aggregates like "Europe" so presets rank true countries only.
 */
function getLeafGeographySet(data: ComparisonData): Set<string> | null {
  const countries = data.dimensions?.geographies?.countries
  if (!countries || Object.keys(countries).length === 0) return null
  const set = new Set<string>()
  for (const list of Object.values(countries)) {
    for (const name of list) {
      if (name && typeof name === 'string') set.add(name)
    }
  }
  return set.size > 0 ? set : null
}

/**
 * Calculate top regions based on market value for a specific year.
 * Only considers geography names listed in `dimensions.geographies.regions`
 * (true macro-regions), not countries. So for an Europe-only dataset you get
 * `['Europe']` instead of Europe + Germany + France.
 */
export function getTopRegionsByMarketValue(
  data: ComparisonData | null,
  year: number = 2023,
  topN: number = 3
): string[] {
  if (!data) return []

  const records = data.data.value.geography_segment_matrix

  if (isUSSingleRegionHierarchy(data)) {
    return rankGeographiesByMarketValueForYear(records, usCensusRegionSet(data), year, topN)
  }
  const regions = data.dimensions.geographies.regions || []
  const regionSet = new Set(regions.filter(Boolean))

  const geographyTotals = new Map<string, number>()

  const accumulate = (geography: string, value: number) => {
    const currentTotal = geographyTotals.get(geography) || 0
    geographyTotals.set(geography, currentTotal + value)
  }

  records.forEach((record: DataRecord) => {
    const geography = record.geography
    if (geography === 'Global') return

    if (regionSet.size > 0) {
      if (!regionSet.has(geography)) return
    }

    const value = record.time_series[year] || 0
    accumulate(geography, value)
  })

  // If we intended to use regions only but have no regional rows in the matrix, fall back
  if (regionSet.size > 0 && geographyTotals.size === 0) {
    records.forEach((record: DataRecord) => {
      const geography = record.geography
      if (geography === 'Global') return
      const value = record.time_series[year] || 0
      accumulate(geography, value)
    })
  }

  const sortedGeographies = Array.from(geographyTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([geography]) => geography)

  return sortedGeographies
}

/**
 * Get all first-level segments for a given segment type
 * @param data - The comparison data
 * @param segmentType - The segment type to get segments for
 * @returns Array of first-level segment names
 */
export function getFirstLevelSegments(
  data: ComparisonData | null,
  segmentType: string
): string[] {
  if (!data) return []

  const segmentDimension = data.dimensions.segments[segmentType]
  if (!segmentDimension) return []

  const hierarchy = segmentDimension.hierarchy || {}
  const allSegments = segmentDimension.items || []

  // Find root segments (those that are parents but not children of any other segment)
  const allChildren = new Set(Object.values(hierarchy).flat())
  const firstLevelSegments: string[] = []

  // Add all segments that have children but are not children themselves
  Object.keys(hierarchy).forEach(parent => {
    if (!allChildren.has(parent) && hierarchy[parent].length > 0) {
      firstLevelSegments.push(parent)
    }
  })

  // Also add standalone segments that are neither parents nor children
  allSegments.forEach(segment => {
    if (!allChildren.has(segment) && !hierarchy[segment]) {
      firstLevelSegments.push(segment)
    }
  })

  return firstLevelSegments.sort()
}

/**
 * Get the first available segment type from the data
 * @param data - The comparison data
 * @returns The first segment type name or null
 */
export function getFirstSegmentType(data: ComparisonData | null): string | null {
  if (!data || !data.dimensions.segments) return null
  
  const segmentTypes = Object.keys(data.dimensions.segments)
  return segmentTypes.length > 0 ? segmentTypes[0] : null
}

/**
 * Calculate top regions based on CAGR (Compound Annual Growth Rate)
 * @param data - The comparison data
 * @param topN - Number of top regions to return (default 2)
 * @returns Array of top region names sorted by CAGR
 */
export function getTopRegionsByCAGR(
  data: ComparisonData | null,
  topN: number = 2
): string[] {
  if (!data) return []

  if (isUSSingleRegionHierarchy(data)) {
    return getTopCountriesByCAGR(data, topN)
  }

  const records = data.data.value.geography_segment_matrix
  const regionSet = new Set((data.dimensions.geographies.regions || []).filter(Boolean))

  const geographyCAGRs = new Map<string, number[]>()

  records.forEach((record: DataRecord) => {
    const geography = record.geography

    if (geography === 'Global') return
    if (regionSet.size > 0 && !regionSet.has(geography)) return

    if (record.cagr !== undefined && record.cagr !== null) {
      const cagrs = geographyCAGRs.get(geography) || []
      cagrs.push(record.cagr)
      geographyCAGRs.set(geography, cagrs)
    }
  })

  let avgCAGRs = Array.from(geographyCAGRs.entries()).map(([geography, cagrs]) => ({
    geography,
    avgCAGR: cagrs.reduce((a, b) => a + b, 0) / cagrs.length
  }))

  if (regionSet.size > 0 && avgCAGRs.length === 0) {
    records.forEach((record: DataRecord) => {
      const geography = record.geography
      if (geography === 'Global') return
      if (record.cagr !== undefined && record.cagr !== null) {
        const cagrs = geographyCAGRs.get(geography) || []
        cagrs.push(record.cagr)
        geographyCAGRs.set(geography, cagrs)
      }
    })
    avgCAGRs = Array.from(geographyCAGRs.entries()).map(([geography, cagrs]) => ({
      geography,
      avgCAGR: cagrs.reduce((a, b) => a + b, 0) / cagrs.length
    }))
  }

  return avgCAGRs
    .sort((a, b) => b.avgCAGR - a.avgCAGR)
    .slice(0, topN)
    .map(item => item.geography)
}

/**
 * Calculate top countries based on CAGR (Compound Annual Growth Rate)
 * @param data - The comparison data
 * @param topN - Number of top countries to return (default 5)
 * @returns Array of top country names sorted by CAGR
 */
export function getTopCountriesByCAGR(
  data: ComparisonData | null,
  topN: number = 5
): string[] {
  if (!data) return []

  const records = data.data.value.geography_segment_matrix
  const leafGeographies = getLeafGeographySet(data)
  /** When hierarchy is missing, skip known non-leaf names only */
  const excludedTopLevel = new Set([
    ...(data.dimensions.geographies.regions || []),
    ...(data.dimensions.geographies.global || []),
  ])

  const geographyCAGRs = new Map<string, number[]>()

  records.forEach((record: DataRecord) => {
    const geography = record.geography

    if (geography === 'Global') return
    if (leafGeographies) {
      if (!leafGeographies.has(geography)) return
    } else if (excludedTopLevel.has(geography)) {
      return
    }

    if (record.cagr !== undefined && record.cagr !== null && !Number.isNaN(record.cagr)) {
      const cagrs = geographyCAGRs.get(geography) || []
      cagrs.push(record.cagr)
      geographyCAGRs.set(geography, cagrs)
    }
  })

  const avgCAGRs = Array.from(geographyCAGRs.entries()).map(([geography, cagrs]) => ({
    geography,
    avgCAGR: cagrs.reduce((a, b) => a + b, 0) / cagrs.length
  }))

  return avgCAGRs
    .sort((a, b) => b.avgCAGR - a.avgCAGR)
    .slice(0, topN)
    .map(item => item.geography)
}

/**
 * Create dynamic filter configuration for Top Market preset
 * @param data - The comparison data
 * @returns Partial FilterState with dynamic values
 */
export function createTopMarketFilters(data: ComparisonData | null): Partial<FilterState> {
  const topRegions = getTopRegionsByMarketValue(data, 2023, 3)
  const firstSegmentType = getFirstSegmentType(data)
  const firstLevelSegments = firstSegmentType
    ? getFirstLevelSegments(data, firstSegmentType)
    : []

  return {
    viewMode: 'geography-mode', // Geography on X-axis, segments as series
    geographies: topRegions,
    segments: firstLevelSegments,
    segmentType: firstSegmentType || 'By Trailer Type',
    yearRange: [2023, 2027],
    dataType: 'value'
  }
}

/**
 * Create dynamic filter configuration for Growth Leaders preset
 * Identifies top 2 regions with highest CAGR and uses first segment type with all first-level segments
 */
export function createGrowthLeadersFilters(data: ComparisonData | null): Partial<FilterState> {
  if (!data) return {
    viewMode: 'geography-mode',
    yearRange: [2025, 2031],
    dataType: 'value'
  }

  // Get top 2 regions with highest CAGR
  const topRegions = getTopRegionsByCAGR(data, 2)
  const firstSegmentType = getFirstSegmentType(data)
  const firstLevelSegments = firstSegmentType
    ? getFirstLevelSegments(data, firstSegmentType)
    : []

  return {
    viewMode: 'geography-mode', // Geography on X-axis, segments as series
    geographies: topRegions,
    segments: firstLevelSegments,
    segmentType: firstSegmentType || 'By Trailer Type',
    yearRange: [2025, 2031],
    dataType: 'value'
  }
}

/**
 * Create dynamic filter configuration for Emerging Markets preset
 * Identifies top 5 countries with highest CAGR and uses first segment type with all first-level segments
 */
export function createEmergingMarketsFilters(data: ComparisonData | null): Partial<FilterState> {
  if (!data) return {
    viewMode: 'geography-mode',
    yearRange: [2025, 2031],
    dataType: 'value'
  }

  // Get top 5 countries with highest CAGR
  const topCountries = getTopCountriesByCAGR(data, 5)
  const firstSegmentType = getFirstSegmentType(data)
  const firstLevelSegments = firstSegmentType
    ? getFirstLevelSegments(data, firstSegmentType)
    : []

  return {
    viewMode: 'geography-mode', // Geography on X-axis, segments as series
    geographies: topCountries,
    segments: firstLevelSegments,
    segmentType: firstSegmentType || 'By Trailer Type',
    yearRange: [2025, 2031],
    dataType: 'value'
  }
}
