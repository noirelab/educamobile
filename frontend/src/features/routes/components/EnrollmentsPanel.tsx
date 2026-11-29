import { useState } from 'react'
import { X } from 'lucide-react'
import type { components } from '@/shared/api/schema'
import { todayLocal } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { useEnrollments, useReplaceEnrollments, useSchoolStudents } from '../hooks'

type RotaLer = components['schemas']['RotaLer']
type InscricaoItem = components['schemas']['InscricaoItem']

type Row = InscricaoItem & { nome: string }

const WEEKDAYS = [0, 1, 2, 3, 4]

export function EnrollmentsPanel({ route, canEdit }: { route: RotaLer; canEdit: boolean }) {
  const enrollments = useEnrollments(route.id)
  const students = useSchoolStudents(route.escola_id, route.turno)
  const save = useReplaceEnrollments(route.id)
  const [draft, setDraft] = useState<Row[] | null>(null)

  if (enrollments.isPending) return <Panel title="Estudantes inscritos"><PageState status="loading" /></Panel>
  if (enrollments.isError) {
    return (
      <Panel title="Estudantes inscritos">
        <PageState status="error" error={enrollments.error} onRetry={() => void enrollments.refetch()} />
      </Panel>
    )
  }

  const saved: Row[] = enrollments.data
    .filter((item) => item.ativa)
    .map((item) => ({
      estudante_id: item.estudante_id,
      parada_id: item.parada_id,
      dias_semana: item.dias_semana,
      vigencia_inicio: item.vigencia_inicio,
      vigencia_fim: item.vigencia_fim,
      nome: item.estudante_nome ?? `Estudante ${item.estudante_id}`,
    }))
  const rows = draft ?? saved
  const routeStops = route.paradas
  const enrolled = new Set(rows.map((row) => row.estudante_id))
  const candidates = (students.data?.itens ?? []).filter((student) => !enrolled.has(student.id))

  function addStudent(id: number) {
    const student = candidates.find((item) => item.id === id)
    if (!student || routeStops.length === 0) return
    const stop = routeStops.find((item) => item.id === student.parada_id) ?? routeStops[0]
    setDraft([
      ...rows,
      { estudante_id: student.id, parada_id: stop.id, dias_semana: WEEKDAYS, vigencia_inicio: todayLocal(), vigencia_fim: null, nome: student.nome },
    ])
  }

  function update(id: number, patch: Partial<Row>) {
    setDraft(rows.map((row) => (row.estudante_id === id ? { ...row, ...patch } : row)))
  }

  async function handleSave() {
    try {
      await save.mutateAsync(
        rows.map((row) => ({
          estudante_id: row.estudante_id,
          parada_id: row.parada_id,
          dias_semana: row.dias_semana,
          vigencia_inicio: row.vigencia_inicio,
          vigencia_fim: row.vigencia_fim,
        })),
      )
      setDraft(null)
      notifySuccess('Inscrições salvas')
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <Panel title="Estudantes inscritos" caption="Quem usa esta rota e em qual parada embarca">
      {routeStops.length === 0 && <p className="text-body text-ink-muted">Defina as paradas da rota antes de inscrever estudantes.</p>}
      {rows.length === 0 && routeStops.length > 0 && <PageState status="empty" emptyText="Nenhum estudante inscrito" />}
      {rows.length > 0 && (
        <ul className="flex flex-col divide-y divide-[var(--line)]">
          {rows.map((row) => (
            <li key={row.estudante_id} className="flex flex-wrap items-center gap-3 py-2">
              <span className="min-w-0 flex-1 truncate text-body font-semibold text-ink">{row.nome}</span>
              <select
                aria-label={`Parada de ${row.nome}`}
                value={row.parada_id}
                disabled={!canEdit}
                onChange={(event) => update(row.estudante_id, { parada_id: Number(event.target.value) })}
                className="h-10 rounded-[12px] border border-line bg-surface px-3 text-body text-ink"
              >
                {routeStops.map((stop) => (
                  <option key={stop.id} value={stop.id}>
                    {stop.nome}
                  </option>
                ))}
              </select>
              {canEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Retirar ${row.nome}`}
                  onClick={() => setDraft(rows.filter((item) => item.estudante_id !== row.estudante_id))}
                >
                  <X aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && routeStops.length > 0 && (
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[240px] flex-1">
            <Field label="Adicionar estudante">
              <select value="" onChange={(event) => addStudent(Number(event.target.value))}>
                <option value="">Escolha um estudante da escola</option>
                {candidates.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.nome}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Button className="mb-3.5" onClick={() => void handleSave()} disabled={draft === null || save.isPending}>
            Salvar inscrições
          </Button>
        </div>
      )}
    </Panel>
  )
}
