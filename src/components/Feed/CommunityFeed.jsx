import { useState } from 'react';
import { Search, SlidersHorizontal, X, ArrowUpDown, Inbox } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DISASTER_TYPES, STATUSES, MUNICIPALITIES } from '../../data/constants';
import ReportCard from './ReportCard';

const SORT_OPTIONS = [
  { id: 'newest',   label: 'Newest First' },
  { id: 'oldest',   label: 'Oldest First' },
  { id: 'upvotes',  label: 'Most Confirmed' },
  { id: 'verified', label: 'Verified First' },
];

export default function CommunityFeed({ compact = false }) {
  const { filteredReports, state, dispatch, stats } = useApp();
  const { activeFilters } = state;
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  const sortedReports = [...filteredReports].sort((a, b) => {
    if (sortBy === 'newest')   return new Date(b.timestamp) - new Date(a.timestamp);
    if (sortBy === 'oldest')   return new Date(a.timestamp) - new Date(b.timestamp);
    if (sortBy === 'upvotes')  return b.upvotes - a.upvotes;
    if (sortBy === 'verified') {
      const order = { verified: 0, unverified: 1, false_alarm: 2 };
      return (order[a.status] ?? 3) - (order[b.status] ?? 3);
    }
    return 0;
  });

  const toggleType = (id) => {
    const curr = activeFilters.types;
    dispatch({ type: 'SET_FILTER', payload: { types: curr.includes(id) ? curr.filter(t => t !== id) : [...curr, id] } });
  };

  const toggleStatus = (id) => {
    const curr = activeFilters.statuses;
    dispatch({ type: 'SET_FILTER', payload: { statuses: curr.includes(id) ? curr.filter(s => s !== id) : [...curr, id] } });
  };

  const hasFilters = activeFilters.types.length > 0 || activeFilters.statuses.length > 0 || activeFilters.municipality || activeFilters.searchQuery;
  const filterCount = activeFilters.types.length + activeFilters.statuses.length + (activeFilters.municipality ? 1 : 0);

  /* ── Compact rail (map side panel) ─────────────────────────── */
  if (compact) {
    return (
      <div className="flex flex-col h-full bg-white">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="dl-eyebrow">Live Feed</p>
            <p className="mt-1 text-[13px] font-semibold text-gov-950">
              {sortedReports.length} incident{sortedReports.length !== 1 ? 's' : ''}
            </p>
          </div>
          {stats.unverified > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-[10px] font-semibold text-red-700 tabular">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
              {stats.unverified} to review
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-2 bg-slate-50/50">
          {sortedReports.length === 0 ? (
            <div className="py-10 text-center">
              <Inbox className="w-6 h-6 mx-auto text-slate-300 mb-2" />
              <p className="text-xs text-slate-400">No reports found</p>
            </div>
          ) : (
            sortedReports.map(r => <ReportCard key={r.id} report={r} compact />)
          )}
        </div>
      </div>
    );
  }

  /* ── Full feed ─────────────────────────────────────────────── */
  return (
    <div className="flex flex-col h-full bg-slate-100">
      {/* Page header */}
      <div className="bg-white border-b border-slate-200 flex-shrink-0">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 pt-5 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="dl-eyebrow">Sorsogon Province · Public Record</p>
              <h1 className="mt-1 text-xl md:text-2xl font-bold tracking-tight text-gov-950">Community Reports</h1>
              <p className="mt-1 text-[13px] text-slate-500">
                Incident reports submitted by residents and validated by barangay and LGU officials.
              </p>
            </div>

            <div className="flex items-center divide-x divide-slate-200 border border-slate-200 rounded-md bg-slate-50/60">
              {[
                { label: 'Total',      value: stats.total },
                { label: 'Verified',   value: stats.verified },
                { label: 'Unverified', value: stats.unverified },
              ].map((s, i) => (
                <div key={s.label} className="px-3.5 py-2 text-center">
                  <p className={`text-sm font-bold tabular leading-none ${
                    i === 1 ? 'text-civic-700' : i === 2 ? 'text-red-700' : 'text-gov-950'
                  }`}>{s.value}</p>
                  <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Toolbar */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by title, description, or location…"
                value={activeFilters.searchQuery}
                onChange={e => dispatch({ type: 'SET_FILTER', payload: { searchQuery: e.target.value } })}
                className="dl-input pl-9 pr-9 py-2"
              />
              {activeFilters.searchQuery && (
                <button
                  onClick={() => dispatch({ type: 'SET_FILTER', payload: { searchQuery: '' } })}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 border border-slate-300 rounded-md bg-white pl-2.5 pr-1">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="text-xs font-medium text-slate-700 bg-transparent border-none outline-none py-2 pr-1 cursor-pointer"
              >
                {SORT_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>

            <button
              onClick={() => setShowFilters(v => !v)}
              className={`dl-btn ${
                showFilters || filterCount > 0
                  ? 'bg-gov-800 text-white border-gov-800 hover:bg-gov-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {filterCount > 0 && (
                <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold ${
                  showFilters || filterCount > 0 ? 'bg-white/20 text-white' : 'bg-gov-100 text-gov-800'
                }`}>
                  {filterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="border-t border-slate-200 bg-slate-50">
            <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-3.5 flex flex-wrap gap-x-8 gap-y-3">
              <div className="min-w-[260px] flex-1">
                <p className="dl-eyebrow mb-2">Hazard Type</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.values(DISASTER_TYPES).map(dt => {
                    const active = activeFilters.types.includes(dt.id);
                    return (
                      <button
                        key={dt.id}
                        onClick={() => toggleType(dt.id)}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-transparent text-white'
                            : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                        }`}
                        style={active ? { backgroundColor: dt.color } : {}}
                      >
                        <span className="text-xs leading-none">{dt.icon}</span>
                        {dt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="dl-eyebrow mb-2">Status</p>
                <div className="flex gap-1.5">
                  {Object.values(STATUSES).map(s => {
                    const active = activeFilters.statuses.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggleStatus(s.id)}
                        className={`rounded border px-2 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? `${s.tailwind.bg} ${s.tailwind.text} ${s.tailwind.border}`
                            : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="dl-eyebrow mb-2">Municipality</p>
                <select
                  value={activeFilters.municipality}
                  onChange={e => dispatch({ type: 'SET_FILTER', payload: { municipality: e.target.value } })}
                  className="text-xs border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-gov-600 focus:ring-1 focus:ring-gov-600/20"
                >
                  <option value="">All municipalities</option>
                  {MUNICIPALITIES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              {hasFilters && (
                <div className="flex items-end">
                  <button
                    onClick={() => dispatch({ type: 'CLEAR_FILTERS' })}
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-red-700 px-2 py-1.5 rounded hover:bg-white"
                  >
                    <X className="w-3.5 h-3.5" />
                    Clear all
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {sortedReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 text-slate-400">
            <div className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-3">
              <Inbox className="w-5 h-5 text-slate-300" />
            </div>
            <p className="text-sm font-semibold text-slate-600">No reports match these filters</p>
            <p className="text-xs mt-1">Adjust the search terms or clear the filters.</p>
          </div>
        ) : (
          <div className="max-w-[1600px] mx-auto p-4 md:p-6">
            <p className="mb-3 text-[11px] font-medium text-slate-500">
              Showing <span className="font-bold text-slate-700 tabular">{sortedReports.length}</span> report{sortedReports.length !== 1 ? 's' : ''}
            </p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {sortedReports.map(r => <ReportCard key={r.id} report={r} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
