export interface ServiceInfo {
  id: string
  name: string
  pid?: number
  port?: number
  status: string
}

export interface LogLine {
  id: string
  text: string
  timestamp: number
  isError: boolean
}

export interface LogPanel {
  serviceId: string
  serviceName: string
  command: string
  lines: LogLine[]
  connected: boolean
  exitCode?: number | null
}

export type DiscoveryMode = 'netstat' | 'tasklist' | 'services' | 'custom'

export interface DiscoveryOption {
  value: DiscoveryMode
  label: string
  description: string
}

export const DISCOVERY_OPTIONS: DiscoveryOption[] = [
  { value: 'netstat',   label: 'Net Listeners', description: 'netstat -ano' },
  { value: 'tasklist',  label: 'Processes',     description: 'tasklist' },
  { value: 'services',  label: 'Win Services',  description: 'Get-Service' },
  { value: 'custom',    label: 'Custom',         description: 'run any command' },
]
