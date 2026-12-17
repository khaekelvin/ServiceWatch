import { useState } from 'react'
import { DISCOVERY_OPTIONS, type DiscoveryMode, type ServiceInfo } from '../types'

interface SidebarProps {
  activeIds: Set<string>
  onToggle: (service: ServiceInfo, command: string) => void
}

function statusDot(status: string) {
  const s = status.toUpperCase()
  if (s === 'LISTENING' || s === 'RUNNING') return 'dot-running'
  if (s === 'STOPPED' || s === 'STOP_PENDING') return 'dot-stopped'
  if (s === 'CUSTOM') return 'dot-custom'
  return 'dot-idle'
}

export default function Sidebar({ activeIds, onToggle }: SidebarProps) {
  const [mode, setMode] = useState<DiscoveryMode>('netstat')
  const [customCmd, setCustomCmd] = useState('')
  const [streamCmd, setStreamCmd] = useState('')
  const [services, setServices] = useState<ServiceInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  async function discover() {
    setLoading(true)
    setError(null)
    const res = await window.api.discoverServices(mode, mode === 'custom' ? customCmd : undefined)
    setLoading(false)
    if (res.success && res.services) {
      setServices(res.services)
    } else {
      setError(res.error ?? 'Unknown error')
    }
  }

  function toggle(service: ServiceInfo) {
    const cmd = streamCmd.trim() ||
      (service.pid
        ? `powershell -Command "Get-Process -Id ${service.pid} -ErrorAction SilentlyContinue | Format-List"`
        : `echo "No stream command set for ${service.name}"`)
    onToggle(service, cmd)
  }

  const filtered = services.filter((s) => {
    const q = filter.toLowerCase()
    return (
      s.name.toLowerCase().includes(q) ||
      s.pid?.toString().includes(q) ||
      s.port?.toString().includes(q)
    )
  })

  return (
    <aside className="flex flex-col w-64 min-w-64 h-full border-r border-terminal-border bg-terminal-panel">
      {/* Title bar area (draggable region handled by Electron) */}
      <div className="flex items-center gap-2 px-4 h-9 border-b border-terminal-border flex-shrink-0">
        <span className="text-xs font-mono text-terminal-dim tracking-widest uppercase">Services</span>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3">
        {/* Mode selector */}
        <div className="space-y-1.5">
          <label className="text-xs text-terminal-dim uppercase tracking-wider">Mode</label>
          <div className="grid grid-cols-2 gap-1">
            {DISCOVERY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                id={`mode-${opt.value}`}
                onClick={() => setMode(opt.value)}
                title={opt.description}
                className={`px-2 py-1.5 rounded text-xs font-mono transition-all ${
                  mode === opt.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-terminal-bg text-terminal-dim hover:text-terminal-text hover:bg-terminal-hover'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {mode === 'custom' && (
            <input
              id="custom-cmd"
              value={customCmd}
              onChange={(e) => setCustomCmd(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && discover()}
              placeholder="e.g. docker ps"
              className="w-full px-2 py-1.5 bg-terminal-bg border border-terminal-border rounded text-xs font-mono text-terminal-text placeholder-terminal-muted focus:outline-none focus:border-blue-500 selectable"
            />
          )}
        </div>

        {/* Stream command */}
        <div className="space-y-1">
          <label className="text-xs text-terminal-dim uppercase tracking-wider">
            Stream Command
          </label>
          <input
            id="stream-cmd"
            value={streamCmd}
            onChange={(e) => setStreamCmd(e.target.value)}
            placeholder="tail -f app.log"
            className="w-full px-2 py-1.5 bg-terminal-bg border border-terminal-border rounded text-xs font-mono text-terminal-text placeholder-terminal-muted focus:outline-none focus:border-blue-500 selectable"
          />
          <p className="text-xs text-terminal-muted leading-tight">
            Run per service when clicked. Leave blank to use a default.
          </p>
        </div>

        {/* Discover button */}
        <button
          id="discover-btn"
          onClick={discover}
          disabled={loading || (mode === 'custom' && !customCmd.trim())}
          className="flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-mono rounded transition-all active:scale-95"
        >
          {loading ? (
            <>
              <span className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin-slow" />
              Scanning...
            </>
          ) : (
            <>▶ Run Discovery</>
          )}
        </button>

        {error && (
          <p className="text-xs text-red-400 font-mono animate-fade-in">✖ {error}</p>
        )}

        {/* Filter */}
        {services.length > 0 && (
          <input
            id="filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter..."
            className="w-full px-2 py-1.5 bg-terminal-bg border border-terminal-border rounded text-xs font-mono text-terminal-text placeholder-terminal-muted focus:outline-none focus:border-blue-500 selectable"
          />
        )}

        {/* Service list */}
        <div className="flex-1 overflow-y-auto space-y-0.5 -mx-1 px-1">
          {filtered.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center h-24 text-terminal-muted text-xs font-mono text-center gap-2">
              {services.length === 0
                ? <><span className="text-xl opacity-30">⚡</span><span>Run discovery first</span></>
                : <span>No matches</span>
              }
            </div>
          )}

          {filtered.map((svc) => {
            const isActive = activeIds.has(svc.id)
            return (
              <button
                key={svc.id}
                id={`svc-${svc.id}`}
                onClick={() => toggle(svc)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left transition-all animate-slide-in ${
                  isActive
                    ? 'bg-blue-600/20 border border-blue-500/30'
                    : 'hover:bg-terminal-hover border border-transparent'
                }`}
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 animate-pulse-dot ${statusDot(svc.status)}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-mono text-terminal-text truncate">{svc.name}</p>
                  <p className="text-xs font-mono text-terminal-muted">
                    {svc.pid && `PID ${svc.pid}`}
                    {svc.port && ` · :${svc.port}`}
                    {!svc.pid && !svc.port && svc.status}
                  </p>
                </div>
                {isActive && <span className="text-blue-400 text-xs flex-shrink-0">●</span>}
              </button>
            )
          })}
        </div>
      </div>

      {/* Footer */}
      {services.length > 0 && (
        <div className="px-3 py-2 border-t border-terminal-border text-xs font-mono flex justify-between flex-shrink-0">
          <span className="text-terminal-muted">{filtered.length} shown</span>
          <span className={activeIds.size >= 9 ? 'text-yellow-400' : 'text-terminal-muted'}>
            {activeIds.size}/9 open
          </span>
        </div>
      )}
    </aside>
  )
}
