import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { API_URL, API_CONFIGURED } from '../lib/api'
import { useAuth } from './AuthContext'

const SocketContext = createContext({ socket: null, connected: false })
// eslint-disable-next-line react-refresh/only-export-components
export const useSocket = () => useContext(SocketContext)

export function SocketProvider({ children }) {
  const { token } = useAuth()
  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)

 useEffect(() => {
  if (!token || !API_CONFIGURED) {
    setSocket(null)
    setConnected(false)
    return undefined
  }
  const s = io(API_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionDelayMax: 5000,
  })
  s.on('connect', () => setConnected(true))
  s.on('disconnect', () => setConnected(false))
  setSocket(s)
  return () => {
    s.removeAllListeners()
    s.disconnect()
  }
}, [token])

  return <SocketContext.Provider value={{ socket, connected }}>{children}</SocketContext.Provider>
}
