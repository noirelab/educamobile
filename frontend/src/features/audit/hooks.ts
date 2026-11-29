import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listAudit } from './api'

export function useAudit(pager: { limit: number; offset: number }) {
  return useQuery({
    queryKey: ['audit', pager.limit, pager.offset],
    queryFn: () => listAudit({ limit: pager.limit, offset: pager.offset }),
    placeholderData: keepPreviousData,
  })
}
