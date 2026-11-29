import { Marker, Polyline, Tooltip } from 'react-leaflet'
import type { components } from '@/shared/api/schema'
import { BaseMap } from '@/shared/map/BaseMap'
import { BusMarker } from '@/shared/map/BusMarker'
import { FitBounds } from '@/shared/map/FitBounds'

type S = components['schemas']

type TripMapProps = {
  stops: S['ParadaDaViagem'][]
  path: S['PontoDoPercurso'][]
  position: S['PosicaoAtual'] | null
}

export function TripMap({ stops, path, position }: TripMapProps) {
  const points = [...stops, ...path].map((point) => ({ latitude: point.latitude, longitude: point.longitude }))
  return (
    <BaseMap className="h-[420px]">
      <FitBounds points={points} />
      {stops.map((stop) => (
        <Marker key={stop.parada_id} position={[stop.latitude, stop.longitude]} title={stop.nome}>
          <Tooltip>{`${stop.ordem + 1}. ${stop.nome}`}</Tooltip>
        </Marker>
      ))}
      {path.length > 1 && (
        <Polyline positions={path.map((point) => [point.latitude, point.longitude])} pathOptions={{ color: '#0f766e', weight: 4 }} />
      )}
      {position && <BusMarker latitude={position.latitude} longitude={position.longitude} label="Ônibus" />}
    </BaseMap>
  )
}
