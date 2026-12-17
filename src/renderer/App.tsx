import { useMemo } from 'react'
import Sidebar from './components/Sidebar'
import PanelGrid from './components/PanelGrid'
import { useLogPanels } from './hooks/useLogPanels'
import type { ServiceInfo } from './types'

export default function App() {
  const { panels, addPanel, removePanel, clearPanel, activeIds } = useLogPanels()

  function handleToggle(service: ServiceInfo, command: string) {
    if (activeIds.has(service.id)) {
      removePanel(service.id)
    } else {
      addPanel(service, command)
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-terminal-bg">
      <Sidebar activeIds={activeIds} onToggle={handleToggle} />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Titlebar / top bar */}
        <header
          className="flex items-center justify-between px-4 h-9 border-b border-terminal-border bg-terminal-panel flex-shrink-0"
          style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
        >
          <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
            <span className="text-sm font-bold gradient-text tracking-tight select-none">
              ⚡ ServiceWatch
            </span>
            {panels.length > 0 && (
              <span className="text-xs font-mono text-terminal-muted">
                {panels.length} panel{panels.length !== 1 ? 's' : ''} open
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-2"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            {panels.length > 0 && (
              <button
                id="close-all"
                onClick={() => panels.forEach((p) => removePanel(p.serviceId))}
                className="px-2.5 py-1 text-xs font-mono text-terminal-muted hover:text-red-400 hover:bg-terminal-hover rounded border border-terminal-border transition-all"
              >
                Close All
              </button>
            )}
            <div className="flex items-center gap-1.5 text-xs font-mono text-terminal-muted">
              <span className="w-1.5 h-1.5 rounded-full dot-running" />
              <span>IPC connected</span>
            </div>
          </div>
        </header>

        <PanelGrid panels={panels} onClose={removePanel} onClear={clearPanel} />
      </div>
    </div>
  )
}
