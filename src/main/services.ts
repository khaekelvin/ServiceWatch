import { spawn } from 'child_process'
import type { IpcMain } from 'electron'

export interface ServiceInfo {
  id: string
  name: string
  pid?: number
  port?: number
  status: string
}

type DiscoveryMode = 'netstat' | 'tasklist' | 'services' | 'custom'

function parseNetstat(output: string): ServiceInfo[] {
  const lines = output.split('\n')
  const seen = new Set<string>()
  const results: ServiceInfo[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('TCP') && !trimmed.startsWith('UDP')) continue

    const parts = trimmed.split(/\s+/)
    if (parts.length < 4) continue

    const proto = parts[0]
    const localAddr = parts[1]
    const pid = parseInt(parts[parts.length - 1], 10)
    if (isNaN(pid)) continue

    const portMatch = localAddr.match(/:(\d+)$/)
    const port = portMatch ? parseInt(portMatch[1], 10) : undefined
    if (!port) continue

    // Determine state
    let status = 'UNKNOWN'
    if (parts.includes('LISTENING')) status = 'LISTENING'
    else if (parts.includes('ESTABLISHED')) status = 'ESTABLISHED'
    else if (parts.length > 3) status = parts[3]

    const key = `${pid}-${port}`
    if (seen.has(key)) continue
    seen.add(key)

    results.push({ id: key, name: `${proto}:${port}`, pid, port, status })
  }

  return results
}

function parseTasklist(output: string): ServiceInfo[] {
  const lines = output.split('\n').slice(3)
  const results: ServiceInfo[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    const parts = trimmed.split(/\s{2,}/)
    if (parts.length < 2) continue

    const name = parts[0].trim()
    const pid = parseInt(parts[1].trim(), 10)
    if (!name || isNaN(pid)) continue

    results.push({
      id: `${pid}-${name}`,
      name: name.replace(/\.exe$/i, ''),
      pid,
      status: 'RUNNING',
    })
  }

  return results
}

function parseWindowsServices(output: string): ServiceInfo[] {
  const results: ServiceInfo[] = []
  let current: { name?: string; status?: string } = {}
  let index = 0

  for (const line of output.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) {
      if (current.name) {
        results.push({
          id: `svc-${index++}`,
          name: current.name,
          status: current.status ?? 'UNKNOWN',
        })
        current = {}
      }
      continue
    }
    if (trimmed.startsWith('Name')) current.name = trimmed.split(':')[1]?.trim()
    else if (trimmed.startsWith('Status')) current.status = trimmed.split(':')[1]?.trim()
  }

  if (current.name) {
    results.push({ id: `svc-${index}`, name: current.name, status: current.status ?? 'UNKNOWN' })
  }

  return results
}

function runCommand(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    let out = ''
    const child = spawn(cmd, args, { shell: true })
    child.stdout.on('data', (d: Buffer) => { out += d.toString() })
    child.stderr.on('data', (d: Buffer) => { out += d.toString() })
    child.on('close', () => resolve(out))
    child.on('error', reject)
  })
}

export function registerServiceHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('services:discover', async (_event, mode: DiscoveryMode, customCommand?: string) => {
    try {
      let output: string
      let services: ServiceInfo[]

      if (mode === 'netstat') {
        output = await runCommand('netstat', ['-ano'])
        services = parseNetstat(output)
      } else if (mode === 'tasklist') {
        output = await runCommand('tasklist', [])
        services = parseTasklist(output)
      } else if (mode === 'services') {
        output = await runCommand('powershell', ['-Command', 'Get-Service | Select-Object Name, Status | Format-List'])
        services = parseWindowsServices(output)
      } else if (mode === 'custom' && customCommand) {
        const parts = customCommand.trim().split(/\s+/)
        output = await runCommand(parts[0], parts.slice(1))
        services = output
          .split('\n')
          .filter((l) => l.trim())
          .map((l, i) => ({
            id: `custom-${i}`,
            name: l.trim().substring(0, 80),
            status: 'CUSTOM',
          }))
      } else {
        return { success: false, error: 'Invalid mode or missing command' }
      }

      return { success: true, services }
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : String(err) }
    }
  })
}
