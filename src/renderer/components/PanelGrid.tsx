import type { LogPanel } from '../types'
import LogPanelCard from './LogPanelCard'

interface Props {
  panels: LogPanel[]
  onClose: (id: string) => void
  onClear: (id: string) => void
}

function gridClass(count: number): string {
  if (count === 1) return 'grid-cols-1 grid-rows-1'
  if (count === 2) return 'grid-cols-2 grid-rows-1'
  if (count === 3) return 'grid-cols-3 grid-rows-1'
  if (count === 4) return 'grid-cols-2 grid-rows-2'
  if (count <= 6) return 'grid-cols-3 grid-rows-2'
  return 'grid-cols-3 grid-rows-3'
}

export default function PanelGrid({ panels, onClose, onClear }: Props) {
  if (panels.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8 text-center">
        {/* Decorative terminal mockup */}
        <div className="relative opacity-50">
          <div className="w-52 h-36 rounded-xl border border-terminal-border bg-terminal-panel flex flex-col overflow-hidden">
            <div className="flex gap-1.5 px-3 py-2.5 border-b border-terminal-border bg-terminal-bg/60">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/70" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-400/70" />
            </div>
            <div className="flex-1 px-4 py-3 space-y-1.5">
              <div className="h-1.5 bg-blue-500/40 rounded-full w-3/4" />
              <div className="h-1.5 bg-green-500/40 rounded-full w-1/2" />
              <div className="h-1.5 bg-terminal-border rounded-full w-2/3" />
              <div className="flex items-center gap-1.5 mt-1">
                <div className="h-1.5 bg-terminal-border rounded-full w-1/4" />
                <div className="w-1.5 h-3 bg-terminal-dim/60 rounded-sm animate-blink" />
              </div>
            </div>
          </div>
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-500/80 animate-ping" />
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-500" />
        </div>

        <div className="space-y-1 max-w-xs">
          <h2 className="text-terminal-text font-semibold text-sm">No panels open</h2>
          <p className="text-terminal-muted text-xs font-mono leading-relaxed">
            Run discovery in the sidebar, then click a service to open its log panel here.
          </p>
        </div>

        <div className="flex flex-col gap-1.5 text-xs font-mono text-terminal-muted/60">
          <span>① Choose a discovery mode</span>
          <span>② Click <span className="text-blue-400">▶ Run Discovery</span></span>
          <span>③ Click any service to open its panel</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`flex-1 grid ${gridClass(panels.length)} gap-2.5 p-2.5 overflow-hidden`}>
      {panels.map((panel) => (
        <LogPanelCard
          key={panel.serviceId}
          panel={panel}
          onClose={onClose}
          onClear={onClear}
        />
      ))}
    </div>
  )
}
