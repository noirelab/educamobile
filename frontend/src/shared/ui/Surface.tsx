import type { ElementType, HTMLAttributes } from 'react'
import { cn } from '@/shared/lib/utils'

type SurfaceProps = HTMLAttributes<HTMLElement> & { as?: ElementType }

export function Surface({ as: Tag = 'div', className, ...props }: SurfaceProps) {
  return <Tag className={cn('surface', className)} {...props} />
}
