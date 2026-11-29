import { useState } from 'react'
import type { components } from '@/shared/api/schema'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { Panel } from '@/shared/ui/Panel'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { useCrewOptions, useRenameRoute } from '../hooks'

type RotaLer = components['schemas']['RotaLer']

export function CrewPanel({ route, canEdit }: { route: RotaLer; canEdit: boolean }) {
  const { vehicles, drivers } = useCrewOptions()
  const save = useRenameRoute()
  const [vehicle, setVehicle] = useState(route.veiculo_id === null ? '' : String(route.veiculo_id))
  const [driver, setDriver] = useState(route.motorista_id === null ? '' : String(route.motorista_id))

  async function handleSave() {
    try {
      await save.mutateAsync({
        id: route.id,
        body: { veiculo_id: vehicle === '' ? null : Number(vehicle), motorista_id: driver === '' ? null : Number(driver) },
      })
      notifySuccess('Escala padrão salva')
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <Panel title="Escala padrão" caption="A viagem do dia pode trocar veículo e motorista">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Veículo padrão">
          <select value={vehicle} disabled={!canEdit} onChange={(event) => setVehicle(event.target.value)}>
            <option value="">Sem veículo</option>
            {(vehicles.data?.itens ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.modelo ? `${item.placa} · ${item.modelo}` : item.placa}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Motorista padrão">
          <select value={driver} disabled={!canEdit} onChange={(event) => setDriver(event.target.value)}>
            <option value="">Sem motorista</option>
            {(drivers.data?.itens ?? []).map((item) => (
              <option key={item.usuario_id} value={item.usuario_id}>
                {item.nome}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {canEdit && (
        <div className="flex justify-end">
          <Button variant="secondary" onClick={() => void handleSave()} disabled={save.isPending}>
            Salvar escala
          </Button>
        </div>
      )}
    </Panel>
  )
}
