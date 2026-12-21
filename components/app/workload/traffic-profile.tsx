'use client'

import { useEffect, useRef, useState } from 'react'
import { Panel } from '@/components/app/page-header'
import { cn } from '@/lib/utils'
import {
  TRAFFIC_PATTERNS,
  TRAFFIC_PATTERN_DETAILS,
  formatRps,
  profileStats,
  roundRps,
  workloadFieldId,
  type TrafficPattern,
  type TrafficPatternSelection,
} from '@/lib/workload'

export function TrafficProfile({
  pattern,
  declaredAverage,
  hours,
  patternError,
  hoursError,
  onPattern,
  onHourChange,
}: {
  pattern: TrafficPatternSelection
  declaredAverage: number
  hours: number[]
  patternError?: string
  hoursError?: string
  onPattern: (pattern: TrafficPattern) => void
  onHourChange: (hour: number, value: number) => void
}) {
  const dragCeilingRef = useRef<number | null>(null)
  const [dragCeiling, setDragCeiling] = useState<number | null>(null)
  const stats = profileStats(hours)
  const peak = stats.peak
  const axisMax = Math.max(dragCeiling ?? 0, peak * 1.15, 1)
  const diverged =
    pattern === 'custom' &&
    Number.isFinite(declaredAverage) &&
    Math.abs(stats.average - declaredAverage) > Math.max(0.05, declaredAverage * 0.02)

  function ceilingFor(currentPeak: number) {
    return Math.max(currentPeak * 1.5, 10)
  }

  function updateFromPointer(index: number, event: React.PointerEvent<SVGRectElement>, ceiling: number) {
    const svg = event.currentTarget.ownerSVGElement
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (rect.height <= 0) return
    const ratio = 1 - (event.clientY - rect.top) / rect.height
    const clamped = Math.min(1, Math.max(0, ratio))
    onHourChange(index, roundRps(clamped * ceiling))
  }

  return (
    <Panel className="flex flex-col gap-6 p-6 md:p-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-xl font-semibold text-foreground">24-hour traffic profile</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Pick a template to fill every hour, then drag a bar or edit a value. The chart updates as you type.
        </p>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium text-foreground">Traffic pattern</legend>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {TRAFFIC_PATTERNS.map((item) => {
            const selected = pattern === item
            const detail = TRAFFIC_PATTERN_DETAILS[item]
            return (
              <button
                key={item}
                id={item === 'steady' ? workloadFieldId('trafficPattern') : undefined}
                type="button"
                aria-pressed={selected}
                onClick={() => onPattern(item)}
                className={cn(
                  'flex flex-col gap-1 rounded-xl border px-4 py-3 text-left transition',
                  selected
                    ? 'border-accent/50 bg-primary/15 shadow-[0_0_32px_-16px_rgb(0_213_255/0.9)]'
                    : 'border-border bg-[#020811]/35 hover:border-accent/35 hover:bg-surface/40',
                )}
              >
                <span className="text-sm font-medium text-foreground">{detail.label}</span>
                <span className="text-xs leading-relaxed text-muted-foreground">{detail.description}</span>
              </button>
            )
          })}
        </div>
        {pattern === 'custom' ? (
          <p className="text-xs text-accent">Custom profile. Hourly edits no longer match a template.</p>
        ) : null}
        {patternError ? (
          <p id={`${workloadFieldId('trafficPattern')}-error`} className="text-xs text-destructive">
            {patternError}
          </p>
        ) : null}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Peak" value={`${formatRps(stats.peak)} req/s`} />
        <Stat label="Average" value={`${formatRps(stats.average)} req/s`} />
      </div>
      {diverged ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Profile average is {formatRps(stats.average)} req/s. The average entered above is {formatRps(declaredAverage)}{' '}
          req/s.
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <div className="flex items-end justify-between text-[11px] text-muted-foreground">
          <span>Requests per second</span>
          <span className="font-mono">{formatRps(axisMax)}</span>
        </div>
        <svg
          viewBox="0 0 240 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={`24-hour traffic chart. Peak ${formatRps(stats.peak)} requests per second. Average ${formatRps(stats.average)} requests per second.`}
          className="h-44 w-full touch-none rounded-xl border border-border bg-[#020811]/45"
        >
          {[0.25, 0.5, 0.75].map((line) => (
            <line
              key={line}
              x1="0"
              x2="240"
              y1={100 - line * 100}
              y2={100 - line * 100}
              stroke="rgb(234 244 255 / 0.12)"
              strokeWidth="1"
            />
          ))}
          {hours.map((hour, index) => {
            const safe = Number.isFinite(hour) ? Math.max(0, hour) : 0
            const height = Math.min(100, (safe / axisMax) * 100)
            const slot = 240 / 24
            const barWidth = slot - 2
            const x = index * slot + 1
            const y = 100 - height
            const isPeak = peak > 0 && safe === peak
            return (
              <g key={index}>
                <rect
                  x={index * slot}
                  y="0"
                  width={slot}
                  height="100"
                  fill="transparent"
                  className="cursor-ns-resize"
                  onPointerDown={(event) => {
                    const ceiling = ceilingFor(peak)
                    dragCeilingRef.current = ceiling
                    setDragCeiling(ceiling)
                    event.currentTarget.setPointerCapture(event.pointerId)
                    updateFromPointer(index, event, ceiling)
                  }}
                  onPointerMove={(event) => {
                    const ceiling = dragCeilingRef.current
                    if (!event.currentTarget.hasPointerCapture(event.pointerId) || ceiling === null) return
                    updateFromPointer(index, event, ceiling)
                  }}
                  onPointerUp={(event) => {
                    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                      event.currentTarget.releasePointerCapture(event.pointerId)
                    }
                    dragCeilingRef.current = null
                    setDragCeiling(null)
                  }}
                  onPointerCancel={() => {
                    dragCeilingRef.current = null
                    setDragCeiling(null)
                  }}
                />
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(height, safe > 0 ? 1.5 : 0)}
                  rx="1"
                  fill={isPeak ? '#00D5FF' : '#008CFF'}
                  opacity={isPeak ? 1 : 0.82}
                  pointerEvents="none"
                />
              </g>
            )
          })}
        </svg>
        <div className="flex justify-between px-0.5 font-mono text-[10px] text-muted-foreground">
          {Array.from({ length: 9 }, (_, index) => (
            <span key={index}>{String(index * 3).padStart(2, '0')}</span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-foreground">Hourly requests per second</h3>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8 xl:grid-cols-12">
          {hours.map((hour, index) => (
            <HourInput key={index} index={index} value={hour} onChange={(next) => onHourChange(index, next)} />
          ))}
        </div>
        {hoursError ? (
          <p id={`${workloadFieldId('hourlyRequestsPerSecond')}-error`} className="text-xs text-destructive">
            {hoursError}
          </p>
        ) : null}
      </div>
    </Panel>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-[#020811]/40 px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-heading text-2xl font-semibold tracking-tight text-foreground">{value}</div>
    </div>
  )
}

function HourInput({
  index,
  value,
  onChange,
}: {
  index: number
  value: number
  onChange: (value: number) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [text, setText] = useState<string | null>(null)
  const label = `${String(index).padStart(2, '0')}:00`

  useEffect(() => {
    if (document.activeElement !== ref.current) setText(null)
  }, [value])

  const shown = text ?? (Number.isFinite(value) ? String(value) : '')

  return (
    <label className="flex flex-col gap-1">
      <span className="font-mono text-[10px] text-muted-foreground">{label}</span>
      <input
        ref={ref}
        aria-label={`Hour ${label} requests per second`}
        inputMode="decimal"
        value={shown}
        onChange={(event) => {
          const next = event.target.value
          if (!/^\d*(\.\d{0,2})?$/.test(next) || next.replace('.', '').length > 12) return
          setText(next)
          if (next === '' || next === '.') {
            onChange(Number.NaN)
            return
          }
          onChange(Number(next))
        }}
        onBlur={() => setText(null)}
        className="w-full rounded-md border border-border bg-[#020811]/55 px-2 py-1.5 font-mono text-xs text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/25"
      />
    </label>
  )
}
