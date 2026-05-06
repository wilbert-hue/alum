import type { ComparisonData } from './types'

const US_CENSUS = ['Northeast', 'Midwest', 'South', 'West'] as const

const TRAILER_SEGMENTS: Record<string, { items: string[] }> = {
  'By Trailer Type': {
    items: [
      'Landscape Trailers',
      'Utility Trailers',
      'Flatdeck Trailers',
      'Dump Trailers',
      'Tilt Trailers',
      'Deckover Trailers',
      'Goosenecks/Fifth Wheels Trailers',
    ],
  },
  'By Load Capacity': {
    items: [
      'Light-Duty (Less than 2,270 Kg)',
      'Medium-Duty (2,271 to 4,535 Kg)',
      'Heavy-Duty (Above 4,535 Kg)',
    ],
  },
  'By Application': {
    items: [
      'Equipment & Machinery Hauling',
      'Bulk Material Transport',
      'Vehicle Transport',
      'Goods & Cargo Transport',
      'Mobile Workshops & Service Units',
      'Temporary Storage & Deployment',
      'Recreational Equipment Transport',
    ],
  },
  'By Industry Vertical': {
    items: [
      'Construction & Infrastructure',
      'Agriculture & Farming',
      'Logistics & Transportation',
      'Manufacturing & Industrial Processing',
      'Mining & Quarrying',
      'Utilities & Energy',
      'Municipal & Public Services',
      'Defense & Emergency Services',
      'Recreational & Leisure Industry',
    ],
  },
}

/**
 * Creates mock/empty data structure for the dashboard
 * This allows the UI to work without real data files
 */
export function createMockData(): ComparisonData {
  const currentYear = new Date().getFullYear()
  const startYear = currentYear - 5
  const baseYear = currentYear
  const forecastYear = currentYear + 5

  const segments: ComparisonData['dimensions']['segments'] = {}
  for (const [key, { items }] of Object.entries(TRAILER_SEGMENTS)) {
    segments[key] = {
      type: 'flat',
      items,
      hierarchy: {},
    }
  }

  return {
    metadata: {
      market_name: 'U.S. Aluminum Trailer Market (sample)',
      market_type: 'Sample',
      industry: 'Trailers & hauling equipment',
      years: Array.from({ length: forecastYear - startYear + 1 }, (_, i) => startYear + i),
      start_year: startYear,
      base_year: baseYear,
      forecast_year: forecastYear,
      historical_years: [startYear, startYear + 1, startYear + 2, startYear + 3, baseYear - 1],
      forecast_years: Array.from({ length: forecastYear - baseYear + 1 }, (_, i) => baseYear + i),
      currency: 'USD',
      value_unit: 'Million',
      volume_unit: 'Units',
      has_value: true,
      has_volume: true,
    },
    dimensions: {
      geographies: {
        global: [],
        regions: ['U.S.'],
        countries: { 'U.S.': [...US_CENSUS] },
        all_geographies: ['U.S.', ...US_CENSUS],
      },
      segments,
    },
    data: {
      value: {
        geography_segment_matrix: [],
      },
      volume: {
        geography_segment_matrix: [],
      },
    },
  }
}
