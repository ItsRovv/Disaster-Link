import { X, Siren, Users, Megaphone, ChevronRight, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DISASTER_TYPES, PRIORITY_LEVELS } from '../data/constants';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const PRIORITY_BADGE = {
  critical: 'bg-red-100 text-red-700 border-red-200',
  high:     'bg-orange-100 text-orange-700 border-orange-200',
  medium:   'bg-yellow-100 text-yellow-700 border-yellow-200',
  low:      'bg-green-100 text-green-700 border-green-200',
};

/* Shared card — same circle size for every item */
function AlertCard({ circleContent, circleBg, ping, title, sub, location, badgeLabel, badgeStyle, time, reporter, onClick, critical }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-start gap-2.5 p-2.5 rounded-md border bg-white text-left group transition-colors ${
        critical ? 'border-red-200 hover:border-red-300' : 'border-slate-200 hover:border-gov-300'
      }`}
      style={{ borderLeftWidth: '3px', borderLeftColor: critical ? '#b91c1c' : '#cbd5e1' }}
    >
      <div className="relative flex-shrink-0 w-9 h-9">
        {ping && (
          <span className="absolute inset-0 rounded-full ping-soft" style={{ backgroundColor: circleBg }} />
        )}
        <div
          className="relative w-9 h-9 rounded flex items-center justify-center text-base leading-none"
          style={{ backgroundColor: circleBg + '22' }}
        >
          {circleContent}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-1">
          <p className="text-[12.5px] font-semibold text-gov-950 leading-snug line-clamp-2">{title}</p>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-gov-600 flex-shrink-0 mt-0.5 transition-colors" />
        </div>
        {sub && <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-1">{sub}</p>}
        {location && <p className="text-[10.5px] text-slate-500 mt-0.5 truncate">{location}</p>}
        <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
          <span className={`inline-flex items-center px-1 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wide ${badgeStyle}`}>
            {badgeLabel}
          </span>
          <span className="flex items-center gap-0.5 text-[10px] text-slate-400">
            <Clock className="w-2.5 h-2.5" />
            {time}
          </span>
          {reporter && <span className="text-[10px] text-slate-400 truncate">· {reporter}</span>}
        </div>
      </div>
    </button>
  );
}

export default function NotificationPanel({ onClose, onNavigate }) {
  const { state, dispatch } = useApp();

  const PRIORITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };
  const verifiedHazards  = state.reports
    .filter(r => r.status === 'verified')
    .sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2));
  const allAnnouncements = state.announcements;
  const totalItems       = verifiedHazards.length + allAnnouncements.length;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Panel */}
      <div className="absolute right-0 top-full mt-2 w-[22rem] sm:w-[26rem] bg-white rounded-lg shadow-panel border border-slate-200 z-50 flex flex-col max-h-[85vh] overflow-hidden slide-down">

        {/* Header */}
        <div className="relative bg-gov-900 px-4 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-7 h-7 rounded bg-red-600/90">
              <Siren className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white font-semibold text-[13px] leading-tight">Emergency Alerts</p>
              <p className="text-gov-200 text-[10px] uppercase tracking-wide">Sorsogon Province · Live</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close alerts"
            className="p-1 rounded text-gov-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-gold-400" />
        </div>

        {/* Summary bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center gap-2 flex-shrink-0">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-600 pulse-dot" />
          <p className="text-slate-600 text-[11px] font-medium flex-1">
            <span className="font-bold text-slate-900 tabular">{totalItems}</span> active alert{totalItems !== 1 ? 's' : ''} across the province
          </p>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1">

          {/* ── SECTION 1: OFFICIAL ALERTS (announcements) — shown first ── */}
          {allAnnouncements.length > 0 && (
            <section>
              <div className="px-4 pt-3 pb-2 flex items-center gap-1.5 border-b border-slate-200">
                <Megaphone className="w-3.5 h-3.5 text-gov-600" />
                <p className="text-[10px] font-bold text-gov-600 uppercase tracking-wider">Official Alerts</p>
                <span className="ml-auto text-[9px] font-bold bg-gov-600 text-white px-1.5 py-0.5 rounded-full">
                  {allAnnouncements.length}
                </span>
              </div>
              <div className="flex flex-col gap-2 p-3">
                {[...allAnnouncements]
                  .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                  .map(a => {
                  const isCritical  = a.priority === 'critical';
                  const dtype       = a.calamityType ? DISASTER_TYPES[a.calamityType] : null;
                  const emoji       = dtype ? dtype.icon : isCritical ? '🚨' : '📢';
                  const circleBg    = dtype ? dtype.color : isCritical ? '#dc2626' : '#4f46e5';
                  const accentColor = dtype ? dtype.color : null;
                  const badgeLabel  = dtype ? dtype.label : PRIORITY_LEVELS[a.priority]?.label || a.priority;
                  const badgeStyle  = dtype
                    ? `${dtype.tailwind.bg} ${dtype.tailwind.text} ${dtype.tailwind.border}`
                    : PRIORITY_BADGE[a.priority] || PRIORITY_BADGE.medium;
                  return (
                    <AlertCard
                      key={a.id}
                      circleContent={emoji}
                      circleBg={circleBg}
                      ping={isCritical}
                      accentColor={accentColor}
                      critical={isCritical}
                      title={a.title}
                      sub={a.affectedAreas?.join(', ')}
                      badgeLabel={badgeLabel}
                      badgeStyle={badgeStyle}
                      time={timeAgo(a.timestamp)}
                      reporter={a.postedBy}
                      onClick={() => { onNavigate('announcements'); onClose(); }}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* ── SECTION 2: SEEKING HELP (incident reports) ── */}
          {verifiedHazards.length > 0 && (
            <section className="border-t border-slate-200">
              <div className="px-4 pt-3 pb-2 flex items-center gap-1.5 border-b border-slate-200">
                <Users className="w-3.5 h-3.5 text-rose-600" />
                <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Seeking Help</p>
                <span className="ml-auto text-[9px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded-full">
                  {verifiedHazards.length}
                </span>
              </div>
              <div className="flex flex-col gap-2 p-3">
                {verifiedHazards.map(r => {
                  const dtype = DISASTER_TYPES[r.type];
                  const isCritical = r.priority === 'critical';
                  return (
                    <AlertCard
                      key={r.id}
                      circleContent={dtype?.icon || '⚠️'}
                      circleBg={dtype?.color || '#dc2626'}
                      ping={isCritical}
                      accentColor={isCritical ? dtype?.color : null}
                      title={r.title}
                      location={`${r.location} · ${r.municipality}`}
                      badgeLabel={dtype?.label || r.type}
                      badgeStyle={isCritical ? 'bg-red-600 text-white border-red-700' : `${dtype?.tailwind.bg} ${dtype?.tailwind.text} ${dtype?.tailwind.border}`}
                      critical={isCritical}
                      time={timeAgo(r.timestamp)}
                      reporter={r.reportedBy}
                      onClick={() => {
                        dispatch({ type: 'SELECT_REPORT', payload: r });
                        onNavigate('map');
                        onClose();
                      }}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Empty state */}
          {totalItems === 0 && (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400">
              <span className="text-4xl mb-2">✅</span>
              <p className="text-sm font-medium">No active alerts</p>
              <p className="text-xs">Sorsogon Province is currently clear</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-4 py-2.5 flex gap-2 flex-shrink-0">
          <button
            onClick={() => { onNavigate('announcements'); onClose(); }}
            className="flex-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 font-semibold py-1.5 rounded transition-colors"
          >
            All Announcements
          </button>
          <div className="w-px bg-slate-200" />
          <button
            onClick={() => { onNavigate('map'); onClose(); }}
            className="flex-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 font-semibold py-1.5 rounded transition-colors"
          >
            View on Map
          </button>
        </div>
      </div>
    </>
  );
}
