import { useEffect, useRef, useState } from 'react'
import { realtime, type ChannelState, type RealtimeMessage } from './socket'

export function useChannel(canal: string | null, onMessage: (message: RealtimeMessage) => void): ChannelState {
  const [state, setState] = useState<ChannelState>('connecting')
  const handler = useRef(onMessage)
  handler.current = onMessage

  useEffect(() => {
    if (!canal) return
    return realtime().subscribe(canal, (message) => handler.current(message), setState)
  }, [canal])

  return canal ? state : 'closed'
}
