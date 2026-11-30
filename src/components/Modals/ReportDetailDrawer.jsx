import { useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  X, MapPin, Clock, User, ThumbsUp, CheckCircle, XCircle, Clock3,
  ShieldCheck, ShieldX, Navigation,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DISASTER_TYPES, STATUSES, ROLES, PRIORITY_LEVELS } from '../../data/constants';

export default function ReportDetailDrawer({ onNavigateToMap }) {
  const { state, dispatch } = useApp();
  const { detailReportId, currentUser } = state;

  const report = detailReportId
    ? state.reports.find(r => r.id === detailReportId)
    : null;

  const isOpen = !!report;
  const canModerate = currentUser && ['lgu', 'barangay', 'agency'].includes(currentUser.role);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') dispatch({ type: 'CLOSE_DETAIL' }); };
    if (isOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, dispatch]);

  if (!isOpen) return null;

  const dt = DISASTER_TYPES[report.type];
  const s = STATUSES[report.status];
  const p = PRIORITY_LEVELS[report.priority];
  const roleInfo = ROLES[report.reporterRole];

  const handleViewOnMap = () => {
    dispatch({ type: 'SELECT_REPORT', payload: report });
    dispatch({ type: 'CLOSE_DETAIL' });
    onNavigateToMap?.();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/45 modal-backdrop"
        onClick={() => dispatch({ type: 'CLOSE_DETAIL' })}
      />

      <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] bg-white shadow-panel border-l border-slate-200 flex flex-col drawer-slide-in overflow-hidden">

        {/* Header band — tinted by hazard type */}
        <div
          className="flex items-start justify-between px-4 py-4 flex-shrink-0 border-b"
          style={{ backgroundColor: dt?.lightColor || '#f1f5f9', borderColor: (dt?.color || '#94a3b8') + '33' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex items-center justify-center w-10 h-10 rounded text-xl flex-shrink-0"
              style={{ backgroundColor: (dt?.color || '#64748b') + '1f' }}
            >
              {dt?.icon || '⚠️'}
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em]" style={{ color: dt?.textColor || '#475569' }}>
                Incident Report
              </p>
              <p className="mt-0.5 font-semibold text-[15px] leading-tight" style={{ color: dt?.textColor || '#334155' }}>
                {dt?.label || 'Incident'}
              </p>
            </div>
          </div>
          <button
            onClick={() => dispatch({ type: 'CLOSE_DETAIL' })}
            aria-label="Close detail"
            className="p-1.5 rounded text-slate-600 hover:bg-black/10 transition-colors flex-shrink-0 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Classifications */}
        <div className="flex items-center gap-1.5 flex-wrap px-4 py-2.5 border-b border-slate-200 bg-white flex-shrink-0">
          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${s?.tailwind.bg} ${s?.tailwind.text} ${s?.tailwind.border}`}>
            {report.status === 'verified'
              ? <CheckCircle className="w-2.5 h-2.5" />
              : report.status === 'false_alarm'
              ? <XCircle className="w-2.5 h-2.5" />
              : <Clock3 className="w-2.5 h-2.5" />}
            {s?.label}
          </span>
          {p && (
            <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${p.tailwind.bg} ${p.tailwind.text}`}>
              {p.label}
            </span>
          )}
          <span className="ml-auto text-[10px] font-mono text-slate-400">
            {report.id?.slice(-8).toUpperCase()}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 space-y-4">

            <h2 className="text-[17px] font-semibold text-gov-950 leading-snug">
              {report.title}
            </h2>

            <p className="text-[13px] text-slate-600 leading-relaxed">
              {report.description}
            </p>

            <div className="dl-rule" />

            {/* Details */}
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="dl-eyebrow">Location</p>
                  <p className="mt-1 text-[12.5px] text-slate-800 font-medium">{report.location}</p>
                  {(report.barangay || report.municipality) && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {report.barangay ? `Brgy. ${report.barangay}, ` : ''}{report.municipality}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="dl-eyebrow">Reported by</p>
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12.5px] text-slate-800">{report.reportedBy}</span>
                    {roleInfo && (
                      <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide ${roleInfo.bg} ${roleInfo.color}`}>
                        {roleInfo.label}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="dl-eyebrow">Reported</p>
                  <p className="mt-1 text-[12.5px] text-slate-800">
                    {formatDistanceToNow(new Date(report.timestamp), { addSuffix: true })}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ThumbsUp className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                <div className="w-full">
                  <p className="dl-eyebrow">Community confirmation</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-[12.5px] text-slate-800 tabular">
                      {report.upvotes} confirmation{report.upvotes !== 1 ? 's' : ''}
                    </span>
                    <button
                      onClick={() => dispatch({ type: 'UPVOTE_REPORT', payload: report.id })}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-civic-800 bg-civic-50 hover:bg-civic-100 px-2 py-1 rounded border border-civic-200 transition-colors"
                    >
                      <ThumbsUp className="w-3 h-3" /> Confirm
                    </button>
                  </div>
                </div>
              </div>

              {report.coordinates && (
                <div className="flex items-start gap-2.5">
                  <Navigation className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="dl-eyebrow">Coordinates</p>
                    <p className="mt-1 text-[11px] text-slate-500 font-mono tabular">
                      {report.coordinates[0].toFixed(4)}°N, {report.coordinates[1].toFixed(4)}°E
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="dl-rule" />

            <button
              onClick={handleViewOnMap}
              className="w-full flex items-center justify-center gap-2 bg-gov-800 hover:bg-gov-700 text-white font-semibold text-[13px] py-2.5 rounded-md transition-colors"
            >
              <Navigation className="w-4 h-4" />
              View on situation map
            </button>

            {canModerate && report.status === 'unverified' && (
              <div className="space-y-2 pt-1">
                <p className="dl-eyebrow">Official moderation</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      dispatch({ type: 'VERIFY_REPORT', payload: report.id });
                      dispatch({ type: 'CLOSE_DETAIL' });
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-civic-700 hover:bg-civic-800 text-white font-semibold text-[13px] py-2.5 rounded-md transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" /> Verify report
                  </button>
                  <button
                    onClick={() => {
                      dispatch({ type: 'REJECT_REPORT', payload: report.id });
                      dispatch({ type: 'CLOSE_DETAIL' });
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-slate-600 border border-slate-300 font-semibold text-[13px] py-2.5 rounded-md transition-colors"
                  >
                    <ShieldX className="w-4 h-4" /> False alarm
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
