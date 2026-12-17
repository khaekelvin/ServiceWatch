import { useEffect, useRef, useState } from 'react'
import type { LogPanel, LogLine } from '../types'

interface Props {
  panel: LogPanel
  onClose: (id: string) => void
  onClear: (id: string) => void
}

function lineClass(line: LogLine): string {
  if (line.isError) return 'text-red-400'
  const t = line.text.toLowerCase()
  if (t.includes('error') || t.includes('fatal') || t.includes('fail')) return 'text-red-400'
  if (t.includes('warn')) return 'text-yellow-400'
  if (t.includes('info') || t.includes('debug')) return 'text-blue-300'
  if (t.includes('success') || t.includes('start') || t.includes('ready') || t.includes('listen')) return 'text-green-400'
  return 'text-terminal-text'
}

function ts(timestamp: number): string {
  return new Date(timestamp).toTimeString().slice(0, 8)
}

export default function LogPanelCard({ panel, onClose, onClear }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [autoScroll, setAutoScroll] = useState(true)
  const [search, setSearch] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  useEffect(() => {
    if (autoScroll) bottomRef.current?.scrollIntoView({ behavior: 'instant' })
  }, [panel.lines, autoScroll])

  function onScroll() {
    const el = scrollRef.current
    if (!el) return
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40
    setAutoScroll(atBottom)
  }

  const lines = search
    ? panel.lines.filter((l) => l.text.toLowerCase().includes(search.toLowerCase()))
    : panel.lines

  return (
    <div className="flex flex-col h-full bg-terminal-panel rounded-lg border border-terminal-border panel-shadow overflow-hidden animate-slide-in relative scanlines">
      {/* Header */}
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b border-terminal-border bg-terminal-bg/60 flex-shrink-0">
        <span
          className={`w-2 h-2 rounded-full flex-shrink-0 ${
            panel.connected
              ? 'dot-running animate-pulse-dot'
              : panel.exitCode !== undefined
              ? 'dot-stopped'
              : 'dot-idle'
          }`}
        />
        <span className="text-xs font-mono text-terminal-text font-semibold truncate flex-1">
          {panel.serviceName}
        </span>
        <span className="text-xs font-mono text-terminal-muted flex-shrink-0">
          {panel.lines.length}
        </span>

        {/* Toolbar */}
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            id={`search-${panel.serviceId}`}
            onClick={() => setShowSearch((v) => !v)}
            className={`px-1.5 py-0.5 rounded text-xs transition-all ${showSearch ? 'text-blue-400 bg-blue-500/10' : 'text-terminal-muted hover:text-terminal-text hover:bg-terminal-hover'}`}
            title="Search"
          >⌕</button>
          <button
            id={`autoscroll-${panel.serviceId}`}
            onClick={() => setAutoScroll((v) => !v)}
            className={`px-1.5 py-0.5 rounded text-xs transition-all ${autoScroll ? 'text-blue-400 bg-blue-500/10' : 'text-terminal-muted hover:text-terminal-text hover:bg-terminal-hover'}`}
            title="Auto-scroll"
          >↓</button>
          <button
            id={`clear-${panel.serviceId}`}
            onClick={() => onClear(panel.serviceId)}
            className="px-1.5 py-0.5 rounded text-xs text-terminal-muted hover:text-yellow-400 hover:bg-terminal-hover transition-all"
            title="Clear"
          >⊘</button>
          <button
            id={`close-${panel.serviceId}`}
            onClick={() => onClose(panel.serviceId)}
            className="px-1.5 py-0.5 rounded text-xs text-terminal-muted hover:text-red-400 hover:bg-terminal-hover transition-all"
            title="Close"
          >✕</button>
        </div>
      </div>

      {/* Search */}
      {showSearch && (
        <div className="px-2.5 py-1.5 border-b border-terminal-border bg-terminal-bg/40 flex-shrink-0">
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter logs..."
            className="w-full px-2 py-1 bg-terminal-bg border border-terminal-border rounded text-xs font-mono text-terminal-text placeholder-terminal-muted focus:outline-none focus:border-blue-500 selectable"
          />
        </div>
      )}

      {/* Command */}
      <div className="px-2.5 py-1 border-b border-terminal-border/40 bg-terminal-bg/20 flex-shrink-0">
        <span className="text-xs font-mono text-terminal-muted selectable">
          <span className="text-blue-400">$</span> {panel.command}
        </span>
      </div>

      {/* Log output */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto px-2.5 py-2 font-mono text-xs space-y-px selectable"
      >
        {lines.length === 0 ? (
          <div className="flex items-center gap-1.5 text-terminal-muted mt-2">
            <span className="animate-blink">▌</span>
            <span>{panel.connected ? 'Waiting for output...' : 'No output'}</span>
          </div>
        ) : (
          lines.map((line) => (
            <div
              key={line.id}
              className="flex gap-2 leading-5 group hover:bg-terminal-hover/30 rounded px-1 -mx-1"
            >
              <span className="text-terminal-muted/40 flex-shrink-0 select-none group-hover:text-terminal-muted/70 transition-colors tabular-nums">
                {ts(line.timestamp)}
              </span>
              <span className={`break-all ${lineClass(line)}`}>{line.text}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 px-2.5 py-1 border-t border-terminal-border bg-terminal-bg/40 flex-shrink-0">
        <span className={`text-xs font-mono ${panel.connected ? 'text-green-400' : 'text-terminal-muted'}`}>
          {panel.connected
            ? '● LIVE'
            : panel.exitCode !== undefined
            ? `● EXIT ${panel.exitCode}`
            : '○ IDLE'}
        </span>
        {!autoScroll && (
          <button
            onClick={() => { setAutoScroll(true); bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }}
            className="ml-auto text-xs font-mono text-blue-400 hover:text-blue-300"
          >
            ↓ jump to bottom
          </button>
        )}
      </div>
    </div>
  )
}
