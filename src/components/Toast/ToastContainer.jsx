import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DISASTER_TYPES, PRIORITY_LEVELS } from '../../data/constants';

function Toast({ toast }) {
  const { dispatch } = useApp();
  const dt = DISASTER_TYPES[toast.type];
  const p = PRIORITY_LEVELS[toast.priority];
  const label =
    toast.kind === 'error' ? 'System notice' : toast.kind === 'announcement' ? 'New announcement' : 'New report';

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: 'REMOVE_TOAST', payload: toast.id });
    }, 7000);
    return () => clearTimeout(timer);
  }, [toast.id, dispatch]);

  return (
    <div
      className="flex items-start gap-2.5 bg-white rounded-md shadow-panel border border-slate-200 p-3 w-[300px] toast-enter"
      style={{ borderLeftWidth: '3px', borderLeftColor: dt?.color || '#94a3b8' }}
    >
      <div
        className="flex-shrink-0 w-8 h-8 rounded flex items-center justify-center text-base mt-0.5"
        style={{ backgroundColor: dt?.lightColor || '#f1f5f9' }}
      >
        {dt?.icon || '⚠️'}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
          <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] ${toast.kind === 'announcement' ? 'text-gold-700' : 'text-red-700'}`}>
            <span className={`w-1.5 h-1.5 rounded-full pulse-dot ${toast.kind === 'announcement' ? 'bg-gold-500' : 'bg-red-600'}`} />
            {label}
          </span>
          {p && (
            <span className={`text-[9px] font-bold px-1 py-0.5 rounded ${p.tailwind.bg} ${p.tailwind.text}`}>
              {p.label}
            </span>
          )}
        </div>
        <p className="text-[12px] font-semibold text-gov-950 leading-snug line-clamp-2">{toast.title}</p>
        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{toast.location}</p>
      </div>

      <button
        onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: toast.id })}
        aria-label="Dismiss notification"
        className="flex-shrink-0 p-0.5 text-slate-400 hover:text-slate-700 mt-0.5"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const { state } = useApp();
  const toasts = state.toasts || [];

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-[6.5rem] right-4 z-[60] flex flex-col gap-2 pointer-events-none">
      {toasts.map(toast => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast toast={toast} />
        </div>
      ))}
    </div>
  );
}
