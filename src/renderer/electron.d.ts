import type { ServiceInfo } from './types'

// Type-safe window.api bridge exposed by the preload script
interface ElectronAPI {
  discoverServices: (mode: string, customCommand?: string) => Promise<{
    success: boolean
    services?: ServiceInfo[]
    error?: string
  }>
  streamStart: (sessionId: string, command: string) => Promise<{
    success: boolean
    alreadyRunning: boolean
  }>
  streamStop: (sessionId: string) => Promise<{ success: boolean }>
  onStreamLine: (cb: (sessionId: string, line: string, isError: boolean) => void) => () => void
  onStreamEnd: (cb: (sessionId: string, exitCode: number | null) => void) => () => void
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
