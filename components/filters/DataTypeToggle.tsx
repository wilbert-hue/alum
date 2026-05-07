'use client'

type DataType = 'value' | 'volume'

export interface DataTypeToggleProps {
  value: DataType
  onChange: (next: DataType) => void
  /** `compact` matches dense sidebars; `default` matches main filter panels and bubble toolbar */
  variant?: 'default' | 'compact'
  className?: string
}

export function DataTypeToggle({
  value,
  onChange,
  variant = 'default',
  className = '',
}: DataTypeToggleProps) {
  const isCompact = variant === 'compact'
  const btn = isCompact
    ? 'flex-1 px-2 py-1.5 text-xs font-medium rounded-md transition-colors'
    : 'flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors'

  const active = 'bg-blue-600 text-white shadow-sm'
  const idle = 'bg-gray-100 text-black hover:bg-gray-200'

  return (
    <div className={className}>
      <label
        className={
          isCompact
            ? 'text-xs font-medium text-black uppercase tracking-wide mb-1 block'
            : 'block text-sm font-medium text-black uppercase tracking-wide mb-2'
        }
      >
        Data type
      </label>
      <div className="flex gap-2">
        <button type="button" className={`${btn} ${value === 'value' ? active : idle}`} onClick={() => onChange('value')}>
          Value
        </button>
        <button type="button" className={`${btn} ${value === 'volume' ? active : idle}`} onClick={() => onChange('volume')}>
          Volume
        </button>
      </div>
    </div>
  )
}
