import { Shield, Bell, Plus, LogIn, LogOut, ChevronDown, Radio } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLES } from '../data/constants';
import { useState } from 'react';
import NotificationPanel from './NotificationPanel';

const NAV_TABS = [
  { id: 'map',           label: 'Live Map'       },
  { id: 'feed',          label: 'Community Feed' },
  { id: 'announcements', label: 'Announcements'  },
  { id: 'dashboard',     label: 'Dashboard'      },
];

export default function Header({ activeTab, setActiveTab, onReportClick, onLoginClick }) {
  const { state, dispatch, stats } = useApp();
  const { currentUser } = state;
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const roleInfo = currentUser ? ROLES[currentUser.role] : null;

  const unverifiedCount = stats.unverified;
  const criticalAlertCount = state.announcements.filter(a => a.priority === 'critical').length + stats.verified;

  const today = new Date().toLocaleDateString('en-PH', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <header className="bg-white border-b-2 border-gov-800 z-50 relative flex-shrink-0">
      {/* ── Official strip ─────────────────────────────────────── */}
      <div className="bg-gov-950 text-gov-100">
        <div className="max-w-[1800px] mx-auto flex items-center justify-between gap-4 px-4 3xl:px-8 h-7 text-[10px] 3xl:text-[11px] tracking-wide">
          <p className="flex items-center gap-2 truncate">
            <span className="font-semibold text-white uppercase tracking-[0.14em]">Republic of the Philippines</span>
            <span className="hidden sm:inline text-gov-500">|</span>
            <span className="hidden sm:inline text-gov-200">Province of Sorsogon · DRRM Office</span>
          </p>
          <div className="flex items-center gap-4 flex-shrink-0">
            <span className="hidden md:flex items-center gap-1.5 text-gov-200">
              <Radio className={`w-3 h-3 ${state.connection === 'live' ? 'text-civic-300' : 'text-gold-300'}`} />
              <span className={`font-semibold ${state.connection === 'live' ? 'text-civic-300' : 'text-gold-300'}`}>
                {state.connection === 'live' ? 'REALTIME LINK ACTIVE' : 'RECONNECTING'}
              </span>
            </span>
            <span className="hidden lg:inline text-gov-300">{today}</span>
            <span className="flex items-center gap-1.5">
              <span className="text-gov-400">Emergency</span>
              <span className="font-bold text-white tracking-wider">911</span>
            </span>
          </div>
        </div>
      </div>

      {/* ── Emergency band ─────────────────────────────────────── */}
      {stats.unverified > 0 && (
        <div className="bg-red-700 text-white">
          <div className="max-w-[1800px] mx-auto px-4 3xl:px-8 h-8 flex items-center gap-2.5 text-[11px] 3xl:text-xs">
            <span className="relative flex w-1.5 h-1.5 flex-shrink-0">
              <span className="absolute inset-0 rounded-full bg-white ping-soft" />
              <span className="relative w-1.5 h-1.5 rounded-full bg-white" />
            </span>
            <p className="truncate">
              <span className="font-bold uppercase tracking-wide">Attention</span>
              <span className="mx-1.5 text-red-300">·</span>
              {unverifiedCount} incident report{unverifiedCount !== 1 ? 's' : ''} awaiting official review
            </p>
            <span className="ml-auto hidden sm:flex items-center gap-1.5 text-red-100 flex-shrink-0">
              <span className="font-semibold text-white">{stats.verified}</span> verified hazard{stats.verified !== 1 ? 's' : ''} in the province
            </span>
          </div>
        </div>
      )}

      {/* ── Masthead ───────────────────────────────────────────── */}
      <div className="max-w-[1800px] mx-auto flex items-stretch justify-between gap-4 px-4 3xl:px-8">
        {/* Crest + wordmark */}
        <button
          onClick={() => setActiveTab('map')}
          className="flex items-center gap-3 py-3 3xl:py-4 select-none flex-shrink-0 text-left"
        >
          <div className="relative flex items-center justify-center w-10 h-10 3xl:w-12 3xl:h-12 rounded-md bg-gov-800 shadow-inset">
            <Shield className="w-5 h-5 3xl:w-6 3xl:h-6 text-white" strokeWidth={2} />
            <span className="absolute -bottom-px left-1 right-1 h-[2px] bg-gold-400" />
          </div>
          <div className="leading-none">
            <span className="block font-bold text-[17px] 3xl:text-xl text-gov-950 tracking-tight">
              DisasterLink
            </span>
            <span className="mt-1.5 block text-[10px] 3xl:text-[11px] font-semibold uppercase tracking-[0.13em] text-slate-500">
              Sorsogon Province
            </span>
          </div>
        </button>

        {/* Primary nav */}
        <nav className="hidden md:flex items-stretch gap-1 flex-1 justify-center">
          {NAV_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center justify-center px-3.5 3xl:px-5 text-[13px] 3xl:text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-gov-900 border-gov-700'
                  : 'text-slate-500 border-transparent hover:text-gov-900 hover:border-slate-300'
              }`}
            >
              {tab.label}
              {tab.id === 'feed' && stats.unverified > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-red-700 text-white text-[9px] font-bold tabular">
                  {stats.unverified > 9 ? '9+' : stats.unverified}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {currentUser && (
            <button
              onClick={onReportClick}
              className="flex items-center gap-1.5 bg-red-700 hover:bg-red-800 text-white text-[13px] 3xl:text-sm font-semibold px-3 py-2 3xl:px-4 rounded-md transition-colors"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span className="hidden sm:inline">Report Incident</span>
            </button>
          )}

          {/* Alerts */}
          <div className="relative">
            <button
              onClick={() => { setShowNotifications(v => !v); setShowUserMenu(false); }}
              aria-label="Emergency alerts"
              className={`relative p-2 rounded-md border transition-colors ${
                showNotifications
                  ? 'text-red-700 bg-red-50 border-red-200'
                  : 'text-slate-500 border-transparent hover:text-gov-900 hover:bg-slate-100'
              }`}
            >
              <Bell className="w-[18px] h-[18px] 3xl:w-5 3xl:h-5" />
              {criticalAlertCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-600 ring-2 ring-white" />
              )}
            </button>
            {showNotifications && (
              <NotificationPanel
                onClose={() => setShowNotifications(false)}
                onNavigate={(tab) => { setActiveTab(tab); }}
              />
            )}
          </div>

          <div className="w-px h-6 bg-slate-200 mx-1 hidden sm:block" />

          {/* Account */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(v => !v)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-md hover:bg-slate-100 transition-colors"
              >
                <div className={`flex items-center justify-center w-7 h-7 3xl:w-8 3xl:h-8 rounded-md text-[11px] font-bold ${roleInfo?.bg} ${roleInfo?.color}`}>
                  {currentUser.name.charAt(0)}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-[12px] font-semibold text-slate-900">{currentUser.name}</p>
                  <p className="text-[10px] font-medium text-slate-500">{roleInfo?.label}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-1.5 w-56 bg-white rounded-md shadow-panel border border-slate-200 py-1 z-50 slide-down">
                  <div className="px-3 py-2.5 border-b border-slate-100">
                    <p className="text-[13px] font-semibold text-gov-950">{currentUser.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{currentUser.municipality}</p>
                    <span className={`inline-block mt-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded ${roleInfo?.bg} ${roleInfo?.color}`}>
                      {roleInfo?.label}
                    </span>
                  </div>
                  <button
                    onClick={() => { dispatch({ type: 'LOGOUT' }); setShowUserMenu(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-slate-600 hover:bg-slate-50 hover:text-red-700 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onLoginClick}
              className="flex items-center gap-1.5 bg-gov-800 hover:bg-gov-700 text-white text-[13px] 3xl:text-sm font-semibold px-3 py-2 rounded-md transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Mobile nav ─────────────────────────────────────────── */}
      <div className="md:hidden flex border-t border-slate-200 overflow-x-auto bg-white">
        {NAV_TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 min-w-max px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'text-gov-900 border-gov-700'
                : 'text-slate-500 border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showUserMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
      )}
    </header>
  );
}
