import { contextBridge, ipcRenderer } from 'electron'
import type { ServiceInfo } from '../main/services'

export type { ServiceInfo }

// Expose a typed API to the renderer via window.api
contextBridge.exposeInMainWorld('api', {
  // Service discovery
  discoverServices: (mode: string, customCommand?: string) =>
    ipcRenderer.invoke('services:discover', mode, customCommand) as Promise<{
      success: boolean
      services?: ServiceInfo[]
      error?: string
    }>,

  // Log streaming — start a command stream
  streamStart: (sessionId: string, command: string) =>
    ipcRenderer.invoke('stream:start', sessionId, command) as Promise<{
      success: boolean
      alreadyRunning: boolean
    }>,

  // Log streaming — stop a command stream
  streamStop: (sessionId: string) =>
    ipcRenderer.invoke('stream:stop', sessionId) as Promise<{ success: boolean }>,

  // Subscribe to stream events (returns unsubscribe fn)
  onStreamLine: (callback: (sessionId: string, line: string, isError: boolean) => void) => {
    const handler = (_: Electron.IpcRendererEvent, sessionId: string, line: string, isError: boolean) =>
      callback(sessionId, line, isError)
    ipcRenderer.on('stream:line', handler)
    return () => ipcRenderer.removeListener('stream:line', handler)
  },

  onStreamEnd: (callback: (sessionId: string, exitCode: number | null) => void) => {
    const handler = (_: Electron.IpcRendererEvent, sessionId: string, code: number | null) =>
      callback(sessionId, code)
    ipcRenderer.on('stream:end', handler)
    return () => ipcRenderer.removeListener('stream:end', handler)
  },
})
