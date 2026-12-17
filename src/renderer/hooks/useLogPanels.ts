import { useState, useEffect, useCallback, useRef } from 'react'
import type { LogPanel, LogLine, ServiceInfo } from '../types'

let lineId = 0
const nextId = () => `l-${++lineId}`

const MAX_PANELS = 9

export function useLogPanels() {
  const [panels, setPanels] = useState<LogPanel[]>([])
  // Always-current mirror of panels — safe to read inside useCallback without stale closure
  const panelsRef = useRef<LogPanel[]>([])
  // Track which sessionIds are actively streaming
  const activeSessions = useRef<Set<string>>(new Set())

  // Keep panelsRef in sync so addPanel can check real panel count without stale closure
  useEffect(() => {
    panelsRef.current = panels
  }, [panels])

  // Wire up global IPC listeners once
  useEffect(() => {
    const offLine = window.api.onStreamLine((sessionId, line, isError) => {
      setPanels((prev) =>
        prev.map((p) => {
          if (p.serviceId !== sessionId) return p
          const logLine: LogLine = { id: nextId(), text: line, timestamp: Date.now(), isError }
          return { ...p, lines: [...p.lines.slice(-1000), logLine] }
        })
      )
    })

    const offEnd = window.api.onStreamEnd((sessionId, exitCode) => {
      activeSessions.current.delete(sessionId)
      setPanels((prev) =>
        prev.map((p) =>
          p.serviceId === sessionId ? { ...p, connected: false, exitCode } : p
        )
      )
    })

    return () => { offLine(); offEnd() }
  }, [])

  const addPanel = useCallback(async (service: ServiceInfo, command: string) => {
    // Use panelsRef (not activeSessions) — streams can end while panels stay open
    if (panelsRef.current.some((p) => p.serviceId === service.id)) return
    if (panelsRef.current.length >= MAX_PANELS) return

    const panel: LogPanel = {
      serviceId: service.id,
      serviceName: service.name,
      command,
      lines: [],
      connected: false,
    }

    setPanels((prev) => [...prev, panel])
    activeSessions.current.add(service.id)

    const result = await window.api.streamStart(service.id, command)
    if (result.success) {
      setPanels((prev) =>
        prev.map((p) => (p.serviceId === service.id ? { ...p, connected: true } : p))
      )
    } else {
      const errLine: LogLine = {
        id: nextId(),
        text: '[error] Failed to start stream',
        timestamp: Date.now(),
        isError: true,
      }
      setPanels((prev) =>
        prev.map((p) =>
          p.serviceId === service.id ? { ...p, lines: [errLine], connected: false } : p
        )
      )
      activeSessions.current.delete(service.id)
    }
  }, [])

  const removePanel = useCallback(async (serviceId: string) => {
    activeSessions.current.delete(serviceId)
    await window.api.streamStop(serviceId)
    setPanels((prev) => prev.filter((p) => p.serviceId !== serviceId))
  }, [])

  const clearPanel = useCallback((serviceId: string) => {
    setPanels((prev) =>
      prev.map((p) => (p.serviceId === serviceId ? { ...p, lines: [] } : p))
    )
  }, [])

  const activeIds = new Set(panels.map((p) => p.serviceId))

  return { panels, addPanel, removePanel, clearPanel, activeIds }
}
