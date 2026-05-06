const fs = require('fs');
const path = require('path');

// Years: 2021-2033
const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

// Geographies: Europe only (country hierarchy per stakeholder spec)
const regions = {
  "Europe": [
    "Germany",
    "United Kingdom",
    "France",
    "Italy",
    "Spain",
    "Switzerland",
    "Netherlands",
    "Sweden",
    "Poland",
    "Rest of Europe"
  ]
};

// Segment definitions (shares sum to 1.0 within each segment type)
const segmentTypes = {
  "By Machine Type": {
    "Cylindrical Gear Grinding Machinery": 0.32,
    "Bevel Gear Grinding Machinery": 0.28,
    "Worm Gear And Worm Shaft Grinding Machinery": 0.22,
    "Others (Rack Gear Grinding Machinery, Gear Tool Grinding Machinery, etc.)": 0.18
  },
  "By Workpiece Diameter": {
    "Up To 200 Mm": 0.38,
    "201 Mm To 500 Mm": 0.32,
    "501 Mm To 1,000 Mm": 0.22,
    "Above 1,000 Mm": 0.08
  },
  "By Automation Level": {
    "Manual Loading Machines": 0.42,
    "Semi-Automated and Fully Automated Machines": 0.58
  },
  "By Machine Condition": {
    "New Machinery": 0.72,
    "Used And Refurbished Machinery": 0.28
  },
  "By Sales Channel": {
    "Direct OEM Sales": 0.48,
    "Distributor And Dealer Sales": 0.52
  },
  "By End-Use Industry": {
    "Automotive And Electric Mobility": 0.22,
    "Aerospace And Defense": 0.12,
    "Industrial Machinery": 0.18,
    "Wind Energy": 0.08,
    "Railway": 0.06,
    "Marine": 0.05,
    "Robotics And Automation": 0.12,
    "Construction And Mining Equipment": 0.10,
    "Others (Agriculture Equipment, Oil and Gas Equipment, Textile Machinery, Medical Precision Devices, etc.)": 0.07
  }
};

const regionBaseValues = {
  "Europe": 295
};

const countryShares = {
  "Europe": {
    "Germany": 0.24,
    "United Kingdom": 0.14,
    "France": 0.14,
    "Italy": 0.12,
    "Spain": 0.09,
    "Switzerland": 0.07,
    "Netherlands": 0.06,
    "Sweden": 0.04,
    "Poland": 0.05,
    "Rest of Europe": 0.05
  }
};

const regionGrowthRates = {
  "Europe": 0.108
};

const segmentGrowthMultipliers = {
  "By Machine Type": {
    "Cylindrical Gear Grinding Machinery": 1.02,
    "Bevel Gear Grinding Machinery": 1.06,
    "Worm Gear And Worm Shaft Grinding Machinery": 1.04,
    "Others (Rack Gear Grinding Machinery, Gear Tool Grinding Machinery, etc.)": 1.10
  },
  "By Workpiece Diameter": {
    "Up To 200 Mm": 0.98,
    "201 Mm To 500 Mm": 1.0,
    "501 Mm To 1,000 Mm": 1.05,
    "Above 1,000 Mm": 1.08
  },
  "By Automation Level": {
    "Manual Loading Machines": 0.95,
    "Semi-Automated and Fully Automated Machines": 1.08
  },
  "By Machine Condition": {
    "New Machinery": 1.05,
    "Used And Refurbished Machinery": 0.92
  },
  "By Sales Channel": {
    "Direct OEM Sales": 1.03,
    "Distributor And Dealer Sales": 0.98
  },
  "By End-Use Industry": {
    "Automotive And Electric Mobility": 1.06,
    "Aerospace And Defense": 1.04,
    "Industrial Machinery": 1.0,
    "Wind Energy": 1.12,
    "Railway": 1.0,
    "Marine": 0.98,
    "Robotics And Automation": 1.14,
    "Construction And Mining Equipment": 1.02,
    "Others (Agriculture Equipment, Oil and Gas Equipment, Textile Machinery, Medical Precision Devices, etc.)": 1.08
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
  'Sample - Europe, By Machine Type:',
  JSON.stringify(valueData['Europe']['By Machine Type'], null, 2)
);
