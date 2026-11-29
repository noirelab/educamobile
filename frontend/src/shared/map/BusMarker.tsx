import L from 'leaflet'
import { Marker, Tooltip } from 'react-leaflet'

const icon = L.divIcon({ className: 'bus-marker', iconSize: [22, 22] })

type BusMarkerProps = { latitude: number; longitude: number; label: string; onClick?: () => void }

export function BusMarker({ latitude, longitude, label, onClick }: BusMarkerProps) {
  return (
    <Marker
      position={[latitude, longitude]}
      icon={icon}
      title={label}
      eventHandlers={onClick ? { click: onClick } : undefined}
    >
      <Tooltip>{label}</Tooltip>
    </Marker>
  )
}
