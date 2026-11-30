import { Map, MessageSquare, Megaphone, LayoutDashboard, Waves, Mountain, Flame, Zap, Wind, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DISASTER_TYPES } from '../data/constants';

const NAV_ITEMS = [
  { id: 'map',           label: 'Situation Map',  Icon: Map             },
  { id: 'feed',          label: 'Community Feed', Icon: MessageSquare   },
  { id: 'announcements', label: 'Announcements',  Icon: Megaphone       },
  { id: 'dashboard',     label: 'Dashboard',      Icon: LayoutDashboard },
];

const TYPE_ICONS = {
  flood:      Waves,
  landslide:  Mountain,
  fire:       Flame,
  earthquake: Zap,
  typhoon:    Wind,
  rescue:     AlertCircle,
  volcanic:   Mountain,
};

export default function Sidebar({ activeTab, setActiveTab }) {
  const { stats, state } = useApp();

  const seismicEvents = state.hazards.filter((hazard) => hazard.source === 'usgs').length;
  const gdacsAlerts = state.hazards.filter((hazard) => hazard.source === 'gdacs').length;
  const wettest = [...state.weather]
    .filter((row) => row.rain24hMm != null)
    .sort((a, b) => b.rain24hMm - a.rain24hMm)
    .slice(0, 3);
  const isLive = state.connection === 'live';

  const hazards = Object.values(DISASTER_TYPES)
    .map(dt => ({ ...dt, count: stats.byType[dt.id] || 0 }))
    .filter(dt => dt.count > 0)
    .sort((a, b) => b.count - a.count);

  const maxHazard = Math.max(1, ...hazards.map(h => h.count));

  return (
    <aside className="hidden lg:flex flex-col w-60 xl:w-64 3xl:w-72 bg-white border-r border-slate-200 flex-shrink-0 overflow-y-auto">

      {/* ── Navigation ─────────────────────────────────────────── */}
      <div className="px-3 pt-5 pb-4">
        <p className="dl-eyebrow px-2 mb-2">Operations</p>
        <nav className="space-y-0.5">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`dl-rail-item ${activeTab === id ? 'dl-rail-item-active' : ''}`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.9} />
              <span className="flex-1 text-left">{label}</span>
              {id === 'feed' && stats.unverified > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-700 text-white text-[10px] font-bold tabular">
                  {stats.unverified}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="dl-rule" />

      {/* ── Active hazards ─────────────────────────────────────── */}
      <div className="px-3 pt-4 pb-4">
        <div className="flex items-baseline justify-between px-2 mb-3">
          <p className="dl-eyebrow">Active Hazards</p>
          <span className="text-[10px] font-semibold text-slate-400 tabular">{hazards.length} types</span>
        </div>

        {hazards.length === 0 ? (
          <p className="px-2 text-[11px] text-slate-400 leading-relaxed">No verified hazards reported.</p>
        ) : (
          <div className="space-y-2.5">
            {hazards.map(dt => {
              const Icon = TYPE_ICONS[dt.id] || AlertCircle;
              return (
                <div key={dt.id} className="px-2 group">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex items-center justify-center w-5 h-5 rounded flex-shrink-0"
                      style={{ backgroundColor: dt.lightColor }}
                    >
                      <Icon className="w-3 h-3" style={{ color: dt.textColor }} strokeWidth={2.2} />
                    </span>
                    <span className="text-xs text-slate-700 flex-1 truncate">{dt.label}</span>
                    <span className="text-xs font-semibold text-slate-900 tabular">{dt.count}</span>
                  </div>
                  <div className="mt-1.5 ml-7 h-[3px] bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{
                        width: `${Math.max(6, (dt.count / maxHazard) * 100)}%`,
                        backgroundColor: dt.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="dl-rule" />

      {/* ── Report status ──────────────────────────────────────── */}
      <div className="px-3 pt-4 pb-4">
        <p className="dl-eyebrow px-2 mb-3">Report Status</p>

        <div className="mx-2 mb-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-gov-950 leading-none tabular">{stats.total}</span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">total reports</span>
        </div>

        <div className="mx-2 space-y-1.5">
          {[
            { label: 'Verified',     value: stats.verified,   dot: 'bg-civic-600',  text: 'text-civic-700'  },
            { label: 'Unverified',   value: stats.unverified, dot: 'bg-red-600',    text: 'text-red-700'    },
            { label: 'False alarm',  value: stats.falseAlarm, dot: 'bg-slate-300',  text: 'text-slate-500'  },
          ].map(row => (
            <div key={row.label} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-slate-600">
                <span className={`w-1.5 h-1.5 rounded-full ${row.dot}`} />
                {row.label}
              </span>
              <span className={`font-semibold tabular ${row.text}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="dl-rule" />

      {/* ── Live official feeds ────────────────────────────────── */}
      <div className="px-3 pt-4 pb-4">
        <div className="flex items-baseline justify-between px-2 mb-3">
          <p className="dl-eyebrow">Live Feeds</p>
          <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] ${isLive ? 'text-civic-700' : 'text-slate-400'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-civic-600 pulse-dot' : 'bg-slate-300'}`} />
            {isLive ? 'Live' : 'Offline'}
          </span>
        </div>

        <div className="mx-2 mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-600">USGS earthquakes (7d)</span>
          <span className="font-semibold text-slate-900 tabular">{seismicEvents}</span>
        </div>
        <div className="mx-2 flex items-center justify-between text-xs">
          <span className="text-slate-600">GDACS alerts (PH)</span>
          <span className="font-semibold text-slate-900 tabular">{gdacsAlerts}</span>
        </div>

        {wettest.length > 0 && (
          <>
            <p className="dl-eyebrow px-2 mt-3.5 mb-1.5">Heaviest rainfall (24h)</p>
            <div className="mx-2 space-y-1">
              {wettest.map((row) => (
                <div key={row.municipality} className="flex items-center justify-between text-[11px]">
                  <span className="truncate text-slate-600">{row.municipality}</span>
                  <span className="font-semibold text-gov-900 tabular">{Math.round(row.rain24hMm)} mm</span>
                </div>
              ))}
            </div>
          </>
        )}

        <p className="px-2 mt-3 text-[10px] leading-relaxed text-slate-400">
          {state.lastSync
            ? `Synced ${new Date(state.lastSync).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}`
            : 'Waiting for feed sync'}
          <br />USGS · GDACS · Open-Meteo
        </p>
      </div>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <div className="mt-auto px-5 py-4 border-t border-slate-200 bg-slate-50/60">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          Provincial DRRM Office
        </p>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
          DisasterLink v1.0<br />
          Sorsogon Province, Region V
        </p>
      </div>
    </aside>
  );
}
