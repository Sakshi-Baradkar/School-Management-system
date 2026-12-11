import React from 'react'
import { Badge } from './ui'
import type { HomeworkStatus } from './types'

export function StatusBadge({ status }: { status: HomeworkStatus }) {
  if (status === 'published') return <Badge tone="ok" dot>Published</Badge>
  if (status === 'draft') return <Badge tone="neutral" dot>Draft</Badge>
  return <Badge tone="bad" dot>Overdue</Badge>
}
