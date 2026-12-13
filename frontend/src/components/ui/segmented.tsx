interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}

export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-clip rounded-md border border-input">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-[calc(var(--control-h)-2px)] px-3 text-muted-foreground focus-visible:outline-offset-[-3px] aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:shadow-[inset_0_-2px_0_var(--fg)]"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
