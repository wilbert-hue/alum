const fs = require('fs');
const path = require('path');

// Years: 2021-2033
const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

// Geographies: U.S. only — census regions (sub-geographies)
const regions = {
  "U.S.": ["Northeast", "Midwest", "South", "West"]
};

// Segment definitions (shares sum to 1.0 within each segment type)
const segmentTypes = {
  "By Trailer Type": {
    "Landscape Trailers": 1 / 7,
    "Utility Trailers": 1 / 7,
    "Flatdeck Trailers": 1 / 7,
    "Dump Trailers": 1 / 7,
    "Tilt Trailers": 1 / 7,
    "Deckover Trailers": 1 / 7,
    "Goosenecks/Fifth Wheels Trailers": 1 / 7
  },
  "By Load Capacity": {
    "Light-Duty (Less than 2,270 Kg)": 0.34,
    "Medium-Duty (2,271 to 4,535 Kg)": 0.4,
    "Heavy-Duty (Above 4,535 Kg)": 0.26
  },
  "By Application": {
    "Equipment & Machinery Hauling": 1 / 7,
    "Bulk Material Transport": 1 / 7,
    "Vehicle Transport": 1 / 7,
    "Goods & Cargo Transport": 1 / 7,
    "Mobile Workshops & Service Units": 1 / 7,
    "Temporary Storage & Deployment": 1 / 7,
    "Recreational Equipment Transport": 1 / 7
  },
  "By Industry Vertical": {
    "Construction & Infrastructure": 0.13,
    "Agriculture & Farming": 0.12,
    "Logistics & Transportation": 0.14,
    "Manufacturing & Industrial Processing": 0.13,
    "Mining & Quarrying": 0.08,
    "Utilities & Energy": 0.1,
    "Municipal & Public Services": 0.09,
    "Defense & Emergency Services": 0.07,
    "Recreational & Leisure Industry": 0.14
  }
};

const regionBaseValues = {
  "U.S.": 295
};

const countryShares = {
  "U.S.": {
    "Northeast": 0.22,
    "Midwest": 0.24,
    "South": 0.32,
    "West": 0.22
  }
};

const regionGrowthRates = {
  "U.S.": 0.108
};

const segmentGrowthMultipliers = {
  "By Trailer Type": {
    "Landscape Trailers": 1.04,
    "Utility Trailers": 1.02,
    "Flatdeck Trailers": 1.05,
    "Dump Trailers": 1.06,
    "Tilt Trailers": 1.03,
    "Deckover Trailers": 1.04,
    "Goosenecks/Fifth Wheels Trailers": 1.07
  },
  "By Load Capacity": {
    "Light-Duty (Less than 2,270 Kg)": 1.02,
    "Medium-Duty (2,271 to 4,535 Kg)": 1.05,
    "Heavy-Duty (Above 4,535 Kg)": 1.08
  },
  "By Application": {
    "Equipment & Machinery Hauling": 1.06,
    "Bulk Material Transport": 1.03,
    "Vehicle Transport": 1.02,
    "Goods & Cargo Transport": 1.04,
    "Mobile Workshops & Service Units": 1.07,
    "Temporary Storage & Deployment": 1.05,
    "Recreational Equipment Transport": 1.08
  },
  "By Industry Vertical": {
    "Construction & Infrastructure": 1.05,
    "Agriculture & Farming": 1.03,
    "Logistics & Transportation": 1.06,
    "Manufacturing & Industrial Processing": 1.04,
    "Mining & Quarrying": 1.02,
    "Utilities & Energy": 1.05,
    "Municipal & Public Services": 1.03,
    "Defense & Emergency Services": 1.02,
    "Recreational & Leisure Industry": 1.07
  }
};

const volumePerMillionUSD = 480;

let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addNoise(value, noiseLevel = 0.03) {
  return value * (1 + (seededRandom() - 0.5) * 2 * noiseLevel);
}

function roundTo1(val) {
  return Math.round(val * 10) / 10;
}

function roundToInt(val) {
  return Math.round(val);
}

function generateTimeSeries(baseValue, growthRate, roundFn) {
  const series = {};
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const rawValue = baseValue * Math.pow(1 + growthRate, i);
    series[year] = roundFn(addNoise(rawValue));
  }
  return series;
}

function generateData(isVolume) {
  const data = {};
  const roundFn = isVolume ? roundToInt : roundTo1;
  const multiplier = isVolume ? volumePerMillionUSD : 1;

  for (const [regionName, countries] of Object.entries(regions)) {
    const regionBase = regionBaseValues[regionName] * multiplier;
    const regionGrowth = regionGrowthRates[regionName];

    data[regionName] = {};
    for (const [segType, segments] of Object.entries(segmentTypes)) {
      data[regionName][segType] = {};
      for (const [segName, share] of Object.entries(segments)) {
        const segGrowth = regionGrowth * segmentGrowthMultipliers[segType][segName];
        const segBase = regionBase * share;
        data[regionName][segType][segName] = generateTimeSeries(segBase, segGrowth, roundFn);
      }
    }

    data[regionName]["By Country"] = {};
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.06;
      const countryBase = regionBase * cShare;
      const countryGrowth = regionGrowth * countryGrowthVariation;
      data[regionName]["By Country"][country] = generateTimeSeries(countryBase, countryGrowth, roundFn);
    }

    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryBase = regionBase * cShare;
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.04;
      const countryGrowth = regionGrowth * countryGrowthVariation;

      data[country] = {};
      for (const [segType, segments] of Object.entries(segmentTypes)) {
        data[country][segType] = {};
        for (const [segName, share] of Object.entries(segments)) {
          const segGrowth = countryGrowth * segmentGrowthMultipliers[segType][segName];
          const segBase = countryBase * share;
          const shareVariation = 1 + (seededRandom() - 0.5) * 0.1;
          data[country][segType][segName] = generateTimeSeries(segBase * shareVariation, segGrowth, roundFn);
        }
      }
    }
  }

  return data;
}

function emptyLeaves(obj) {
  if (obj === null || typeof obj !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = typeof v === 'object' && v !== null && !Array.isArray(v) ? emptyLeaves(v) : {};
  }
  return out;
}

function buildSegmentationAnalysis() {
  const byRegion = {};
  for (const [regionName, countries] of Object.entries(regions)) {
    byRegion[regionName] = {};
    for (const c of countries) {
      byRegion[regionName][c] = {};
    }
  }

  const segmentSkeleton = emptyLeaves(segmentTypes);

  return {
    Global: {
      ...segmentSkeleton,
      "By Region": byRegion
    }
  };
}

seed = 42;
const valueData = generateData(false);
seed = 7777;
const volumeData = generateData(true);

const outDir = path.join(__dirname, 'public', 'data');
fs.writeFileSync(path.join(outDir, 'value.json'), JSON.stringify(valueData, null, 2));
fs.writeFileSync(path.join(outDir, 'volume.json'), JSON.stringify(volumeData, null, 2));
fs.writeFileSync(
  path.join(outDir, 'segmentation_analysis.json'),
  JSON.stringify(buildSegmentationAnalysis(), null, 2)
);

console.log('Generated value.json, volume.json, segmentation_analysis.json');
console.log('Segment types:', Object.keys(segmentTypes));
console.log(
  'Sample - U.S., By Trailer Type:',
  JSON.stringify(valueData['U.S.']['By Trailer Type'], null, 2)
);
