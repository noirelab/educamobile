import { useState } from 'react'
import { Button } from '@/shared/ui/button'
import { FloatingField } from '@/shared/ui/FloatingField'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { useSaveSettings, useSettings } from '../hooks'
import { changedValues } from '../schemas'

export function SettingsPage() {
  const query = useSettings()
  const save = useSaveSettings()
  const [draft, setDraft] = useState<Record<string, string>>({})

  if (query.isPending) return <PageState status="loading" />
  if (query.isError) return <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />

  const original = Object.fromEntries(query.data.map((item) => [item.chave, item.valor]))
  const values = Object.fromEntries(query.data.map((item) => [item.chave, draft[item.chave] ?? String(item.valor)]))
  const changed = changedValues(original, values)

  async function handleSave() {
    if (!changed || Object.keys(changed).length === 0) return
    try {
      await save.mutateAsync(changed)
      setDraft({})
      notifySuccess('Configuração salva')
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Configuração" description="Limites das regras de alerta e avisos às famílias" />
      <Panel dense className="max-w-[720px] p-6 lg:p-6">
        <div className="grid gap-x-4 sm:grid-cols-2">
          {query.data.map((item) => (
            <FloatingField
              key={item.chave}
              label={item.descricao}
              inputMode="decimal"
              value={values[item.chave]}
              error={changed === null && Number.isNaN(Number(values[item.chave].replace(',', '.'))) ? 'Número inválido' : undefined}
              onChange={(event) => setDraft({ ...draft, [item.chave]: event.target.value })}
            />
          ))}
        </div>
        <div className="flex justify-end pt-4">
          <Button onClick={() => void handleSave()} disabled={!changed || Object.keys(changed).length === 0 || save.isPending}>
            Salvar configuração
          </Button>
        </div>
      </Panel>
    </div>
  )
}
