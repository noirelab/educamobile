import { useNavigate } from 'react-router-dom'
import type { components } from '@/shared/api/schema'
import { BaseMap } from '@/shared/map/BaseMap'
import { BusMarker } from '@/shared/map/BusMarker'
import { FitBounds } from '@/shared/map/FitBounds'

type ItemDaFrota = components['schemas']['ItemDaFrota']

export function FleetMap({ items }: { items: ItemDaFrota[] }) {
  const navigate = useNavigate()
  const moving = items.filter((item) => item.posicao !== null)
  return (
    <BaseMap className="h-[420px]">
      <FitBounds points={moving.map((item) => ({ latitude: item.posicao!.latitude, longitude: item.posicao!.longitude }))} />
      {moving.map((item) => (
        <BusMarker
          key={item.viagem_id}
          latitude={item.posicao!.latitude}
          longitude={item.posicao!.longitude}
          label={`${item.rota_nome}${item.placa ? ` · ${item.placa}` : ''}`}
          onClick={() => navigate(`/trips/${item.viagem_id}`)}
        />
      ))}
    </BaseMap>
  )
}
