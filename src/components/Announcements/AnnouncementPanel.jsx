import { formatDistanceToNow } from 'date-fns';
import { Megaphone, AlertTriangle, Info, MapPin, Clock, Building2, Inbox } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PRIORITY_LEVELS, ROLES, DISASTER_TYPES } from '../../data/constants';

const PRIORITY_ICONS = {
  critical: <AlertTriangle className="w-3 h-3" />,
  high:     <AlertTriangle className="w-3 h-3" />,
  medium:   <Info className="w-3 h-3" />,
  low:      <Info className="w-3 h-3" />,
};

const PRIORITY_BORDER = {
  critical: '#b91c1c',
  high:     '#c2410c',
  medium:   '#b45309',
  low:      '#0f766e',
};

function AnnouncementCard({ announcement }) {
  const priority = PRIORITY_LEVELS[announcement.priority] || PRIORITY_LEVELS.medium;
  const roleInfo = ROLES[announcement.role] || ROLES.agency;
  const calamity = announcement.calamityType ? DISASTER_TYPES[announcement.calamityType] : null;
  const accent = PRIORITY_BORDER[announcement.priority] || '#64748b';
  const isCritical = announcement.priority === 'critical';

  return (
    <article
      className="bg-white border border-slate-200 rounded-lg overflow-hidden fade-in hover:shadow-card transition-shadow"
      style={{ borderLeftWidth: '3px', borderLeftColor: accent }}
    >
      <div className="p-4 md:p-5">
        {/* Classification row */}
        <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
          <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${priority.tailwind.bg} ${priority.tailwind.text}`}>
            {PRIORITY_ICONS[announcement.priority]}
            {priority.label}
          </span>

          {calamity && (
            <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${calamity.tailwind.bg} ${calamity.tailwind.text}`}>
              <span className="text-[11px] leading-none">{calamity.icon}</span>
              {calamity.label}
            </span>
          )}

          {announcement.calamityType === 'typhoon' && announcement.typhoonSignal && (
            <span className="inline-flex items-center gap-1 rounded bg-cyan-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
              Signal No. {announcement.typhoonSignal}
            </span>
          )}

          <span className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${roleInfo.bg} ${roleInfo.color}`}>
            {roleInfo.label}
          </span>

          <span className="ml-auto flex items-center gap-1 text-[10px] text-slate-400 whitespace-nowrap">
            <Clock className="w-3 h-3" />
            {formatDistanceToNow(new Date(announcement.timestamp), { addSuffix: true })}
          </span>
        </div>

        {/* Title */}
        <h3 className={`font-semibold text-gov-950 leading-snug ${isCritical ? 'text-[16px]' : 'text-[15px]'}`}>
          {announcement.title}
        </h3>

        {/* Body */}
        <p className="mt-2 text-[13px] leading-relaxed text-slate-600 whitespace-pre-line">
          {announcement.content}
        </p>

        {/* Affected areas */}
        {announcement.affectedAreas && announcement.affectedAreas.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="dl-eyebrow mb-1.5">Affected Areas</p>
            <div className="flex flex-wrap gap-1">
              {announcement.affectedAreas.map(area => (
                <span
                  key={area}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                >
                  <MapPin className="w-2.5 h-2.5 text-slate-400" /> {area}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Issuing office */}
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Building2 className="w-3 h-3 text-slate-400" />
          <span className="font-medium text-slate-600">{announcement.postedBy}</span>
          <span className="text-slate-300">·</span>
          <span>Official bulletin</span>
        </div>
      </div>
    </article>
  );
}

export default function AnnouncementPanel() {
  const { state } = useApp();
  const sorted = [...state.announcements].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );

  const criticalCount = sorted.filter(a => a.priority === 'critical').length;

  const ordered = [
    ...sorted.filter(a => a.priority === 'critical'),
    ...sorted.filter(a => a.priority === 'high'),
    ...sorted.filter(a => a.priority !== 'critical' && a.priority !== 'high'),
  ];

  return (
    <div className="flex flex-col h-full bg-slate-100">
      {/* Page header */}
      <div className="bg-white border-b border-slate-200 flex-shrink-0">
        <div className="max-w-5xl mx-auto px-4 md:px-6 pt-5 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-md bg-gov-800 flex-shrink-0 mt-0.5">
                <Megaphone className="w-[18px] h-[18px] text-white" strokeWidth={2} />
              </div>
              <div>
                <p className="dl-eyebrow">Sorsogon Province · Official Bulletins</p>
                <h1 className="mt-1 text-xl md:text-2xl font-bold tracking-tight text-gov-950">Announcements</h1>
                <p className="mt-1 text-[13px] text-slate-500">
                  Advisories issued by barangay, municipal, and national agencies.
                </p>
              </div>
            </div>

            <div className="flex items-center divide-x divide-slate-200 border border-slate-200 rounded-md bg-slate-50/60">
              <div className="px-3.5 py-2 text-center">
                <p className="text-sm font-bold text-gov-950 tabular leading-none">{sorted.length}</p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">Bulletins</p>
              </div>
              <div className="px-3.5 py-2 text-center">
                <p className={`text-sm font-bold tabular leading-none ${criticalCount > 0 ? 'text-red-700' : 'text-slate-400'}`}>{criticalCount}</p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">Critical</p>
              </div>
            </div>
          </div>

          {/* Critical advisory banner */}
          {criticalCount > 0 && (
            <div className="mt-4 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3 py-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[12px] font-bold text-red-800 uppercase tracking-wide">
                  {criticalCount} critical alert{criticalCount !== 1 ? 's' : ''} in effect
                </p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-red-700">
                  Mandatory evacuation and/or emergency warnings apply to parts of the province. Read every bulletin carefully before travelling.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bulletins */}
      <div className="flex-1 overflow-y-auto">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 text-slate-400">
            <div className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-3">
              <Inbox className="w-5 h-5 text-slate-300" />
            </div>
            <p className="text-sm font-semibold text-slate-600">No announcements yet</p>
            <p className="text-xs mt-1">Official bulletins will appear here once issued.</p>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto p-4 md:p-6">
            <p className="mb-3 text-[11px] font-medium text-slate-500">
              Ordered by severity, then recency
            </p>
            <div className="space-y-3">
              {ordered.map(a => <AnnouncementCard key={a.id} announcement={a} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
