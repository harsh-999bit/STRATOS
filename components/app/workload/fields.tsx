'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export const controlClass =
  'w-full rounded-lg border border-border bg-[#020811]/55 px-3 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent/70 focus:ring-2 focus:ring-accent/25 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/30'

type FieldChrome = {
  id: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  className?: string
}

function FieldChrome({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: FieldChrome & { children: React.ReactNode }) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {required ? (
          <span className="text-accent" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </label>
      {hint ? (
        <p id={hintId} className="-mt-1 text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function describedBy(id: string, hint?: string, error?: string) {
  return [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined
}

export function TextField({
  id,
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  placeholder,
  maxLength,
}: FieldChrome & {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
}) {
  return (
    <FieldChrome id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        aria-required={required}
        onChange={(event) => onChange(event.target.value)}
        className={controlClass}
      />
    </FieldChrome>
  )
}

export function TextAreaField({
  id,
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  placeholder,
  maxLength,
}: FieldChrome & {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
}) {
  return (
    <FieldChrome id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={id}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={4}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        aria-required={required}
        onChange={(event) => onChange(event.target.value)}
        className={cn(controlClass, 'resize-y leading-relaxed')}
      />
    </FieldChrome>
  )
}

export function NumberField({
  id,
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  integer = false,
}: FieldChrome & {
  value: number
  onChange: (value: number) => void
  integer?: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [text, setText] = useState<string | null>(null)
  const shown = text ?? (Number.isFinite(value) ? String(value) : '')

  useEffect(() => {
    if (document.activeElement !== ref.current) setText(null)
  }, [value])

  return (
    <FieldChrome id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <input
        ref={ref}
        id={id}
        inputMode={integer ? 'numeric' : 'decimal'}
        value={shown}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => {
          const next = event.target.value
          const pattern = integer ? /^\d*$/ : /^\d*(\.\d{0,2})?$/
          if (!pattern.test(next) || next.replace('.', '').length > 12) return
          setText(next)
          if (next === '' || next === '.') {
            onChange(Number.NaN)
            return
          }
          onChange(Number(next))
        }}
        onBlur={() => setText(null)}
        className={cn(controlClass, 'font-mono')}
      />
    </FieldChrome>
  )
}

export function SelectField({
  id,
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  options,
}: FieldChrome & {
  value: string
  onChange: (value: string) => void
  options: readonly { value: string; label: string }[]
}) {
  return (
    <FieldChrome id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <select
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
        className={controlClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldChrome>
  )
}

export function CheckboxField({
  id,
  label,
  hint,
  error,
  checked,
  onChange,
  className,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
}) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label
        htmlFor={id}
        className="flex items-start gap-3 rounded-xl border border-border bg-[#020811]/35 px-4 py-3.5"
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 size-4 accent-[#008CFF]"
        />
        <span className="flex flex-col gap-1">
          <span className="text-sm font-medium text-foreground">{label}</span>
          {hint ? (
            <span id={hintId} className="text-xs leading-relaxed text-muted-foreground">
              {hint}
            </span>
          ) : null}
        </span>
      </label>
      {error ? (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
