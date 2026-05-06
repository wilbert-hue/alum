'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

export type CMITheadCell = {
  text: string
  colspan: number
  rowspan: number
}

export type CMITableBlock = {
  id: string
  label: string
  documentTitle: string
  theadTop: CMITheadCell[]
  columns: string[]
  rows: Record<string, string | number>[]
}

export type CMIPayload = {
  sourceFile: string
  documentTitle: string
  tables: CMITableBlock[]
}

/** Per-column-group styling: saturated enough to read as “color”, restrained enough for enterprise. */
type ColumnGroupStyle = {
  top: string
  sub: string
  cellEven: string
  cellOdd: string
  cellBorder: string
  text: string
}

function splitMainHeading(documentTitle: string): { headline: string; subline: string } {
  const v = documentTitle.indexOf('Verified directory')
  if (v > 0) {
    return {
      headline: documentTitle.slice(0, v).trim(),
      subline: documentTitle.slice(v).trim(),
    }
  }
  return { headline: documentTitle.trim(), subline: '' }
}

function resolveGroupStyle(label: string): ColumnGroupStyle {
  const t = label.toLowerCase()
  const baseText = 'text-[#1c1917]'

  if (/^s\.?\s*no\.?$/i.test(label.trim()) || t.includes('s.no')) {
    return {
      top: 'bg-[#1a365d] text-white font-semibold text-center shadow-sm',
      sub: 'bg-[#2c5282] text-white font-medium text-center',
      cellEven: 'bg-[#dde8f5]',
      cellOdd: 'bg-[#cfd9eb]',
      cellBorder: 'border-[#8fa3c0]',
      text: 'text-[#1a365d] font-semibold tabular-nums',
    }
  }
  if (t.includes('customer information')) {
    return {
      top: 'bg-[#2f5f5e] text-white font-semibold text-center shadow-sm',
      sub: 'bg-[#7fb3b1] text-[#0d2827] font-medium text-center',
      cellEven: 'bg-[#eef8f7]',
      cellOdd: 'bg-[#dff2f0]',
      cellBorder: 'border-[#6ba8a5]/50',
      text: baseText,
    }
  }
  if (t.includes('contact detail')) {
    return {
      top: 'bg-[#3d4f8f] text-white font-semibold text-center shadow-sm',
      sub: 'bg-[#96a7e0] text-[#161f3d] font-medium text-center',
      cellEven: 'bg-[#f3f5ff]',
      cellOdd: 'bg-[#e6eafe]',
      cellBorder: 'border-[#7d8fce]/50',
      text: baseText,
    }
  }
  if (t.includes('used and refurbished') || (t.includes('buying') && t.includes('driver'))) {
    return {
      top: 'bg-[#5c3d6b] text-white font-semibold text-center shadow-sm',
      sub: 'bg-[#c4a8d4] text-[#2a1c32] font-medium text-center',
      cellEven: 'bg-[#faf6fc]',
      cellOdd: 'bg-[#f2e8f7]',
      cellBorder: 'border-[#9c7bad]/45',
      text: baseText,
    }
  }
  if (t.includes('purchasing behaviour') || t.includes('purchasing behavior')) {
    return {
      top: 'bg-[#3d5230] text-white font-semibold text-center shadow-sm',
      sub: 'bg-[#b3c9a0] text-[#1f2918] font-medium text-center',
      cellEven: 'bg-[#f5faf2]',
      cellOdd: 'bg-[#eaf3e4]',
      cellBorder: 'border-[#87a873]/45',
      text: baseText,
    }
  }
  if (t.includes('solution requirement')) {
    return {
      top: 'bg-[#8b4c34] text-white font-semibold text-center shadow-sm',
      sub: 'bg-[#e2b5a0] text-[#3d2219] font-medium text-center',
      cellEven: 'bg-[#fdf9f6]',
      cellOdd: 'bg-[#faf0e8]',
      cellBorder: 'border-[#c4836e]/45',
      text: baseText,
    }
  }
  if (t.includes('cmi insight')) {
    return {
      top: 'bg-[#1e4d42] text-white font-semibold text-center shadow-sm',
      sub: 'bg-[#8fc9bc] text-[#0c2420] font-medium text-center',
      cellEven: 'bg-[#f0faf7]',
      cellOdd: 'bg-[#e2f5ef]',
      cellBorder: 'border-[#5fa896]/45',
      text: baseText,
    }
  }
  return {
    top: 'bg-[#2c5282] text-white font-semibold text-center shadow-sm',
    sub: 'bg-[#90cdf4] text-[#1a365d] font-medium text-center',
    cellEven: 'bg-[#f0f9ff]',
    cellOdd: 'bg-[#e0f2fe]',
    cellBorder: 'border-[#63b3ed]/50',
    text: baseText,
  }
}

function getGroupLabelForDataColumn(theadTop: CMITheadCell[], colIndex: number): string {
  let offset = 0
  for (const cell of theadTop) {
    if (cell.rowspan >= 2 && /s\.?\s*no/i.test(cell.text)) {
      continue
    }
    if (colIndex >= offset && colIndex < offset + cell.colspan) {
      return cell.text
    }
    offset += cell.colspan
  }
  return ''
}

function subHeaderClassForColumn(theadTop: CMITheadCell[], colIndex: number): string {
  const label = getGroupLabelForDataColumn(theadTop, colIndex)
  return resolveGroupStyle(label).sub
}

const ACCORDION_BAR_BY_INDEX = [
  'border-b border-[#2f5f5e]/30 bg-gradient-to-r from-teal-50 via-cyan-50/80 to-sky-50/90 hover:from-teal-100/70',
  'border-b border-[#3d4f8f]/30 bg-gradient-to-r from-indigo-50 via-violet-50/70 to-blue-50/90 hover:from-indigo-100/60',
  'border-b border-[#1e4d42]/30 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-cyan-50/90 hover:from-emerald-100/60',
] as const

const ACCORDION_TITLE_BY_INDEX = [
  'text-[#134948]',
  'text-[#273063]',
  'text-[#134038]',
] as const

const ACCORDION_CHEVRON_BY_INDEX = [
  'text-[#2f5f5e]',
  'text-[#3d4f8f]',
  'text-[#1e4d42]',
] as const

const BADGE_BY_INDEX = [
  'border-[#5a9e9c]/50 text-[#0f3836] bg-white/90',
  'border-[#6b7fce]/55 text-[#1f2850] bg-white/90',
  'border-[#4a9984]/50 text-[#0d2f29] bg-white/90',
] as const

interface CustomerIntelligenceCMIAccordionProps {
  title?: string
  dataUrl?: string
}

export function CustomerIntelligenceCMIAccordion({
  title,
  dataUrl = '/data/customer_intelligence_cmi.json',
}: CustomerIntelligenceCMIAccordionProps) {
  const [payload, setPayload] = useState<CMIPayload | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(dataUrl)
        if (!res.ok) throw new Error(`Failed to load ${dataUrl}: ${res.status}`)
        const data = (await res.json()) as CMIPayload
        if (cancelled) return
        setPayload(data)
        setOpenId(data.tables[0]?.id ?? null)
      } catch (e) {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : 'Failed to load customer intelligence data')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [dataUrl])

  if (loadError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        {loadError}
      </div>
    )
  }

  if (!payload) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-teal-200/60 bg-gradient-to-br from-teal-50 to-cyan-50/50 py-20 text-[#134e4a]">
        <p className="text-sm font-medium tracking-tight">Loading customer intelligence…</p>
      </div>
    )
  }

  const { headline, subline } = splitMainHeading(payload.documentTitle)
  const snoStyle = resolveGroupStyle('S.No.')

  return (
    <div className="overflow-hidden rounded-xl border border-[#2c5282]/25 bg-white shadow-md ring-1 ring-[#2c5282]/10">
      <header className="relative border-b border-[#1a365d]/40 bg-gradient-to-br from-[#1a365d] via-[#2c5282] to-[#285e61] px-5 py-7 text-center text-white md:py-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.12),transparent_55%)]" />
        <div className="relative mx-auto max-w-5xl space-y-2.5">
          <h1 className="text-lg font-semibold leading-snug tracking-tight text-white md:text-xl">
            {headline}
          </h1>
          {subline ? (
            <p className="text-xs font-normal leading-relaxed text-teal-100/95 md:text-sm">{subline}</p>
          ) : null}
        </div>
        <div className="relative mt-5 flex flex-col items-center gap-1 border-t border-white/15 pt-4">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-200/90">
            Customer intelligence
          </span>
          {title ? (
            <span className="text-xs font-normal text-cyan-100/85">{title}</span>
          ) : null}
        </div>
      </header>

      <div className="space-y-3 bg-gradient-to-b from-[#f0fdfa] via-[#f8fafc] to-[#eef2ff] p-4 md:p-5">
        {payload.tables.map((table, ti) => {
          const isOpen = openId === table.id
          const i = ti % ACCORDION_BAR_BY_INDEX.length
          return (
            <div
              key={table.id}
              className="overflow-hidden rounded-lg border border-[#2c5282]/15 bg-white shadow-sm"
              role="listitem"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : table.id)}
                className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${ACCORDION_BAR_BY_INDEX[i]}`}
                aria-expanded={isOpen}
              >
                {isOpen ? (
                  <ChevronDown className={`h-5 w-5 shrink-0 ${ACCORDION_CHEVRON_BY_INDEX[i]}`} strokeWidth={2} />
                ) : (
                  <ChevronRight className={`h-5 w-5 shrink-0 ${ACCORDION_CHEVRON_BY_INDEX[i]}`} strokeWidth={2} />
                )}
                <span
                  className={`text-xs font-semibold uppercase tracking-wide ${ACCORDION_TITLE_BY_INDEX[i]}`}
                >
                  {table.label}
                </span>
                <span
                  className={`ml-auto rounded-md border px-2.5 py-0.5 text-[11px] font-medium ${BADGE_BY_INDEX[i]}`}
                >
                  {table.rows.length} rows
                </span>
              </button>

              {isOpen && (
                <div className="overflow-x-auto border-t border-[#2c5282]/12 bg-white p-2 md:p-3">
                  <table className="min-w-max border-collapse text-[11px] leading-snug md:text-xs">
                    <thead>
                      <tr>
                        {table.theadTop.map((cell, idx) => {
                          const g = resolveGroupStyle(cell.text)
                          return (
                            <th
                              key={`top-${idx}-${cell.text.slice(0, 12)}`}
                              colSpan={cell.colspan}
                              rowSpan={cell.rowspan}
                              className={`${g.top} border ${g.cellBorder} px-2 py-2.5 align-middle`}
                            >
                              <span className="inline-block max-w-[14rem] font-medium leading-snug">
                                {cell.text}
                              </span>
                            </th>
                          )
                        })}
                      </tr>
                      <tr>
                        {table.columns.map((col, ci) => (
                          <th
                            key={col}
                            className={`${subHeaderClassForColumn(table.theadTop, ci)} max-w-[10rem] border px-1.5 py-2 align-middle ${resolveGroupStyle(getGroupLabelForDataColumn(table.theadTop, ci)).cellBorder}`}
                          >
                            <span className="inline-block w-full break-words text-center font-medium">
                              {col}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, ri) => {
                        const even = ri % 2 === 0
                        return (
                          <tr key={ri}>
                            <td
                              className={`border px-2 py-2 text-center text-xs ${snoStyle.cellBorder} ${even ? snoStyle.cellEven : snoStyle.cellOdd} ${snoStyle.text}`}
                            >
                              {row._sNo}
                            </td>
                            {table.columns.map((col, ci) => {
                              const g = resolveGroupStyle(getGroupLabelForDataColumn(table.theadTop, ci))
                              const bg = even ? g.cellEven : g.cellOdd
                              return (
                                <td
                                  key={col}
                                  className={`min-w-[4.5rem] border px-2 py-2 align-top ${g.cellBorder} ${bg} ${g.text}`}
                                >
                                  {String(row[col] ?? '')}
                                </td>
                              )
                            })}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <footer className="border-t border-[#2c5282]/15 bg-gradient-to-r from-teal-50/50 to-indigo-50/40 px-4 py-2 text-center text-[10px] text-[#2c5282]">
        Source: <span className="font-medium text-[#1a365d]">{payload.sourceFile}</span>
      </footer>
    </div>
  )
}

export default CustomerIntelligenceCMIAccordion
