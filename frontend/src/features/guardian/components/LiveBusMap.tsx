import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import { BaseMap } from '@/shared/map/BaseMap'
import { BusMarker } from '@/shared/map/BusMarker'

type Point = { latitude: number; longitude: number }

function Follow({ point }: { point: Point }) {
  const map = useMap()
  useEffect(() => {
    map.setView([point.latitude, point.longitude])
  }, [map, point.latitude, point.longitude])
  return null
}

export function LiveBusMap({ point }: { point: Point }) {
  return (
    <BaseMap center={point} zoom={15} className="h-[260px]">
      <Follow point={point} />
      <BusMarker latitude={point.latitude} longitude={point.longitude} label="Ônibus" />
    </BaseMap>
  )
}
