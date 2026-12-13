import { cn } from '@/lib/utils'

/** `value` em percentual inteiro. O valor também aparece em texto ao lado, por conta de quem usa. */
export function Progress({ value, label, className, barClassName }: { value: number; label: string; className?: string; barClassName?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className={cn('h-1 overflow-hidden rounded-[2px] bg-border', className)}>
      <div className={cn('h-full bg-muted-foreground', barClassName)} style={{ width: `${value}%` }} />
    </div>
  )
}
