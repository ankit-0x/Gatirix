import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { useSocket } from '../context/SocketContext'

/** In-ride chat between rider and captain. Messages are persisted server-side. */
export function useChat(rideId, role, open) {
  const { socket } = useSocket()
  const [state, setState] = useState({ rideId: null, messages: [], unread: 0 })
  const openRef = useRef(open)
  openRef.current = open

  // everything is keyed by rideId, so switching rides can never leak old messages
  const messages = state.rideId === rideId ? state.messages : []
  const unread = state.rideId === rideId ? state.unread : 0

  useEffect(() => {
    if (!rideId) return undefined
    let alive = true
    api
      .get(`/rides/${rideId}/messages`)
      .then((r) => alive && setState({ rideId, messages: r.data.messages || [], unread: 0 }))
      .catch(() => alive && setState({ rideId, messages: [], unread: 0 }))
    return () => {
      alive = false
    }
  }, [rideId])

  useEffect(() => {
    if (!socket || !rideId) return undefined
    const onMsg = (m) => {
      if (m.rideId !== rideId) return
      setState((s) => {
        const base = s.rideId === rideId ? s : { rideId, messages: [], unread: 0 }
        const bump = m.from !== role && !openRef.current ? 1 : 0
        return { ...base, messages: [...base.messages, m], unread: base.unread + bump }
      })
    }
    socket.on('chat:message', onMsg)
    return () => socket.off('chat:message', onMsg)
  }, [socket, rideId, role])

  useEffect(() => {
    if (open) setState((s) => (s.unread ? { ...s, unread: 0 } : s))
  }, [open])

  const send = useCallback(
    (text) =>
      new Promise((resolve) => {
        if (!socket || !socket.connected) return resolve({ ok: false, message: 'You are offline' })
        return socket.emit('chat:send', { rideId, text }, (res) => resolve(res || { ok: false }))
      }),
    [socket, rideId],
  )

  return { messages, unread, send }
}
