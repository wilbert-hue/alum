/**
 * Reads the U.S. aluminum trailer Sample Framework Customer Database CMI `.xlsx` and writes
 * `public/data/customer_intelligence_cmi.json` for the dashboard.
 *
 * Sheet names: Proposition 1 - Basic, Proposition 2 - Advance, Proposition 3 - Premium (optional `Home` is skipped).
 * Run: `npm run export-cmi` or `node scripts/export-cmi-to-json.cjs`
 */
const XLSX = require('xlsx')
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const xlsxPath = path.join(
  root,
  'Sample Framework Customer Database_U.S. Aluminum Trailer Market_CMI.xlsx'
)
const outPath = path.join(root, 'public', 'data', 'customer_intelligence_cmi.json')

const SHEET_IDS = {
  'Proposition 1 - Basic': 'proposition-1-standard',
  'Proposition 2 - Advance': 'proposition-2-advance',
  'Proposition 3 - Premium': 'proposition-3-premium',
}

const SHEETS = Object.keys(SHEET_IDS)

function uniqueColumnLabels(labels) {
  const counts = {}
  return labels.map((raw) => {
    const base = String(raw ?? '').trim() || 'Column'
    counts[base] = (counts[base] || 0) + 1
    return counts[base] === 1 ? base : `${base} (${counts[base]})`
  })
}

function buildTopHeaderCells(merges, row4) {
  const inHeader = merges.filter((m) => m.s.r === 4).sort((a, b) => a.s.c - b.s.c)

  const cells = []
  let expectedC = 0
  for (const m of inHeader) {
    if (m.s.c < expectedC) continue
    if (m.s.c > expectedC) {
      for (let c = expectedC; c < m.s.c; c++) {
        const t = String(row4[c] ?? '')
          .replace(/\r\n/g, ' ')
          .trim()
        cells.push({ text: t || '—', colspan: 1, rowspan: 1 })
      }
    }
    const text = String(row4[m.s.c] ?? '')
      .replace(/\r\n/g, ' ')
      .trim()
    const colspan = m.e.c - m.s.c + 1
    const rowspan = m.e.r - m.s.r + 1
    cells.push({
      text: text || '—',
      colspan,
      rowspan,
    })
    expectedC = m.e.c + 1
  }
  while (expectedC < row4.length) {
    const t = String(row4[expectedC] ?? '')
      .replace(/\r\n/g, ' ')
      .trim()
    if (t) {
      cells.push({ text: t, colspan: 1, rowspan: 1 })
    }
    expectedC += 1
  }
  return cells
}

function processSheet(wb, sheetName) {
  const s = wb.Sheets[sheetName]
  if (!s) throw new Error(`Missing sheet: ${sheetName}`)
  const data = XLSX.utils.sheet_to_json(s, { header: 1, defval: '' })
  const merges = s['!merges'] || []
  const row0 = data[0] || []
  const row4 = data[4] || []
  const row5 = data[5] || []

  const documentTitle = String(row0[0] ?? '')
    .replace(/\r\n/g, ' ')
    .trim()

  const topCells = buildTopHeaderCells(merges, row4)
  const subHeaders = row5.slice(1).map((x) => String(x ?? '').trim())
  const columnKeys = uniqueColumnLabels(subHeaders)

  const rows = []
  for (let r = 6; r < data.length; r++) {
    const line = data[r]
    if (!line || line.length === 0) continue
    const first = line[0]
    if (first === '' || first === null || first === undefined) continue
    const obj = { _sNo: first }
    for (let i = 1; i < columnKeys.length + 1; i++) {
      const key = columnKeys[i - 1]
      obj[key] = line[i] ?? ''
    }
    const allEmpty = columnKeys.every((k) => !String(obj[k] ?? '').trim())
    if (allEmpty && !String(obj._sNo).trim()) continue
    rows.push(obj)
  }

  return {
    id: SHEET_IDS[sheetName] || sheetName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    label: sheetName,
    documentTitle,
    theadTop: topCells,
    columns: columnKeys,
    rows,
  }
}

const wb = XLSX.readFile(xlsxPath)
const tables = SHEETS.map((n) => processSheet(wb, n))

const payload = {
  sourceFile: 'Sample Framework Customer Database_U.S. Aluminum Trailer Market_CMI.xlsx',
  documentTitle: tables[0]?.documentTitle || '',
  tables,
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8')
console.log(
  'Wrote',
  outPath,
  `(${tables.length} tables, ${tables.reduce((a, t) => a + t.rows.length, 0)} rows)`
)
