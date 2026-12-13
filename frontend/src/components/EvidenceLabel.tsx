import type { EvidenceType } from '@/api/types'
import { EVIDENCE } from '@/lib/labels'

export const EvidenceLabel = ({ type }: { type: EvidenceType }) => (
  <span className="text-xs text-muted-foreground" title={EVIDENCE[type].help}>{EVIDENCE[type].label}</span>
)
