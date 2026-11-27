import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

const ToastContext = createContext({ toast: () => {} })
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext).toast

const STYLE = {
  info: { icon: 'ri-information-fill', bar: 'bg-sky', fg: 'text-sky' },
  success: { icon: 'ri-checkbox-circle-fill', bar: 'bg-success', fg: 'text-success' },
  error: { icon: 'ri-error-warning-fill', bar: 'bg-danger', fg: 'text-danger' },
}

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => setItems((s) => s.filter((t) => t.id !== id)), [])

  const toast = useCallback(
    (message, type = 'info') => {
      if (!message) return
      const id = ++idRef.current
      setItems((s) => [...s.slice(-2), { id, message, type }])
      setTimeout(() => dismiss(id), type === 'error' ? 6000 : 4200)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[2000] flex flex-col items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {items.map((t) => (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            className="glass pointer-events-auto relative flex w-full max-w-md animate-pop items-start gap-3 overflow-hidden rounded-2xl border border-line py-3 pl-5 pr-3 text-sm font-medium shadow-sheet"
          >
            <span className={`absolute inset-y-0 left-0 w-1.5 ${STYLE[t.type].bar}`} aria-hidden="true" />
            <i className={`${STYLE[t.type].icon} ${STYLE[t.type].fg} text-lg leading-5`} aria-hidden="true" />
            <span className="flex-1 leading-5">{t.message}</span>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2">
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
