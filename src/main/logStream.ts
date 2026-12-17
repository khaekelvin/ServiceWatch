import { spawn, type ChildProcess } from 'child_process'
import type { IpcMain, WebContents } from 'electron'

interface StreamSession {
  process: ChildProcess
  senders: Set<WebContents>
}

const sessions = new Map<string, StreamSession>()

export function registerLogStreamHandlers(ipcMain: IpcMain): void {
  // Start streaming a command and forward lines to the renderer via IPC push
  ipcMain.handle('stream:start', (event, sessionId: string, command: string) => {
    if (sessions.has(sessionId)) {
      // Already running — just add this sender
      sessions.get(sessionId)!.senders.add(event.sender)
      return { success: true, alreadyRunning: true }
    }

    const parts = command.trim().split(/\s+/)
    const cmd = parts[0]
    const args = parts.slice(1)

    const senders = new Set<WebContents>([event.sender])

    function broadcast(channel: string, ...args2: unknown[]): void {
      for (const sender of senders) {
        if (!sender.isDestroyed()) {
          sender.send(channel, ...args2)
        }
      }
    }

    const child = spawn(cmd, args, { shell: true })

    child.stdout.on('data', (chunk: Buffer) => {
      const lines = chunk.toString().split('\n')
      for (const line of lines) {
        if (line.trim()) {
          broadcast('stream:line', sessionId, line, false)
        }
      }
    })

    child.stderr.on('data', (chunk: Buffer) => {
      const lines = chunk.toString().split('\n')
      for (const line of lines) {
        if (line.trim()) {
          broadcast('stream:line', sessionId, line, true)
        }
      }
    })

    child.on('close', (code) => {
      broadcast('stream:end', sessionId, code)
      sessions.delete(sessionId)
    })

    child.on('error', (err) => {
      broadcast('stream:line', sessionId, `[error] ${err.message}`, true)
      broadcast('stream:end', sessionId, -1)
      sessions.delete(sessionId)
    })

    sessions.set(sessionId, { process: child, senders })
    return { success: true, alreadyRunning: false }
  })

  // Stop a stream session
  ipcMain.handle('stream:stop', (_event, sessionId: string) => {
    const session = sessions.get(sessionId)
    if (session) {
      try { session.process.kill() } catch { /* already dead */ }
      sessions.delete(sessionId)
    }
    return { success: true }
  })
}
