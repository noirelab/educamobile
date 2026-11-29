import { useMutation } from '@tanstack/react-query'
import { downloadReport, type ReportKind } from './api'

export function useDownloadReport() {
  return useMutation({
    mutationFn: async ({ kind, de, ate }: { kind: ReportKind; de: string; ate: string }) => {
      const file = await downloadReport(kind, de, ate)
      const url = URL.createObjectURL(file.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.filename ?? `${kind}-${de}-${ate}.csv`
      link.click()
      URL.revokeObjectURL(url)
    },
  })
}
