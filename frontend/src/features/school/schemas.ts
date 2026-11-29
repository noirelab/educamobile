export const ARRIVAL_STATE: Record<string, { label: string; tone: 'muted' | 'warning' | 'success' }> = {
  a_caminho: { label: 'A caminho', tone: 'muted' },
  aguardando: { label: 'Desceu', tone: 'warning' },
  recebido: { label: 'Recebido', tone: 'success' },
}
