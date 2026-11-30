import { formatDistanceToNow } from 'date-fns';
import {
  MapPin, Clock, User, ThumbsUp, CheckCircle, XCircle,
  ShieldCheck, ShieldX,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DISASTER_TYPES, STATUSES, ROLES } from '../../data/constants';

function TypeBadge({ type, compact }) {
  const dt = DISASTER_TYPES[type];
  if (!dt) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded font-semibold uppercase tracking-[0.05em] ${
        compact ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] px-1.5 py-0.5'
      }`}
      style={{ backgroundColor: dt.lightColor, color: dt.textColor }}
    >
      <span className="text-[11px] leading-none">{dt.icon}</span>
      {dt.label}
    </span>
  );
}

function StatusBadge({ status, compact }) {
  const s = STATUSES[status];
  if (!s) return null;
  const Icon =
    status === 'verified' ? CheckCircle :
    status === 'false_alarm' ? XCircle :
    Clock;
  const dot =
    status === 'verified' ? 'bg-civic-600' :
    status === 'false_alarm' ? 'bg-slate-400' :
    'bg-red-600';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border font-semibold ${
        compact ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] px-1.5 py-0.5'
      } ${s.tailwind.bg} ${s.tailwind.text} ${s.tailwind.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {s.label}
    </span>
  );
}

function RoleBadge({ role }) {
  const r = ROLES[role];
  if (!r) return null;
  return (
    <span className={`text-[9px] font-semibold px-1 py-0.5 rounded uppercase tracking-wide ${r.bg} ${r.color}`}>
      {r.label}
    </span>
  );
}

export default function ReportCard({ report, compact = false, showActions = false }) {
  const { dispatch, state } = useApp();
  const { currentUser } = state;
  const canModerate = currentUser && ['lgu', 'barangay', 'agency'].includes(currentUser.role);

  const dt = DISASTER_TYPES[report.type];

  const handleCardClick = compact
    ? () => dispatch({ type: 'SELECT_REPORT', payload: report })
    : () => dispatch({ type: 'OPEN_DETAIL', payload: report.id });

  return (
    <article
      onClick={handleCardClick}
      className={`group bg-white border border-slate-200 overflow-hidden cursor-pointer card-hover fade-in ${
        compact ? 'rounded-md' : 'rounded-lg'
      } hover:border-slate-400`}
      style={{ borderLeftWidth: '3px', borderLeftColor: dt?.color || '#94a3b8' }}
    >
      <div className={compact ? 'p-2.5' : 'p-3.5'}>
        {/* Classification row */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <TypeBadge type={report.type} compact={compact} />
          <StatusBadge status={report.status} compact={compact} />
          {report.priority === 'critical' && (
            <span className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-red-700">
              Critical
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className={`mt-2 font-semibold text-gov-950 leading-snug ${compact ? 'text-[12.5px] line-clamp-2' : 'text-[14px] line-clamp-2'}`}>
          {report.title}
        </h3>

        {!compact && (
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600 line-clamp-3">
            {report.description}
          </p>
        )}

        {/* Meta */}
        <div className={`mt-2.5 space-y-1 ${compact ? 'text-[10px]' : 'text-[11px]'} text-slate-500`}>
          <p className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3 h-3 flex-shrink-0 text-slate-400" />
            <span className="truncate">{report.location}</span>
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <p className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 flex-shrink-0 text-slate-400" />
              {formatDistanceToNow(new Date(report.timestamp), { addSuffix: true })}
            </p>
            <p className="flex items-center gap-1.5 min-w-0">
              <User className="w-3 h-3 flex-shrink-0 text-slate-400" />
              <span className="truncate">{report.reportedBy}</span>
              {!compact && <RoleBadge role={report.reporterRole} />}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className={`mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 ${compact ? 'mt-2' : ''}`}>
          <button
            onClick={(e) => { e.stopPropagation(); dispatch({ type: 'UPVOTE_REPORT', payload: report.id }); }}
            className="inline-flex items-center gap-1.5 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:border-civic-300 hover:bg-civic-50 hover:text-civic-800 transition-colors"
          >
            <ThumbsUp className="w-3 h-3" />
            <span className="tabular">{report.upvotes}</span>
            <span className="hidden sm:inline">confirm</span>
          </button>

          {(showActions || canModerate) && report.status === 'unverified' ? (
            <div className="flex gap-1">
              <button
                onClick={(e) => { e.stopPropagation(); dispatch({ type: 'VERIFY_REPORT', payload: report.id }); }}
                className="inline-flex items-center gap-1 rounded border border-civic-200 bg-civic-50 px-1.5 py-0.5 text-[10px] font-semibold text-civic-800 hover:bg-civic-100 transition-colors"
              >
                <ShieldCheck className="w-3 h-3" /> Verify
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); dispatch({ type: 'REJECT_REPORT', payload: report.id }); }}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
              >
                <ShieldX className="w-3 h-3" /> False
              </button>
            </div>
          ) : (
            !compact && report.status === 'verified' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-civic-700">
                <CheckCircle className="w-3 h-3" />
                Validated
              </span>
            )
          )}
        </div>
      </div>
    </article>
  );
}
