import { useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import DisasterMap from './components/Map/DisasterMap';
import CommunityFeed from './components/Feed/CommunityFeed';
import AnnouncementPanel from './components/Announcements/AnnouncementPanel';
import GovDashboard from './components/Dashboard/GovDashboard';
import ReportModal from './components/Modals/ReportModal';
import LoginModal from './components/Modals/LoginModal';
import ReportDetailDrawer from './components/Modals/ReportDetailDrawer';
import ToastContainer from './components/Toast/ToastContainer';
import AIChatbot from './components/AI/AIChatbot';

function BootScreen({ error, connection }) {
  return (
    <div className="flex flex-col items-center justify-center h-[100dvh] bg-gov-950 text-center px-6">
      <div className="flex items-center justify-center w-12 h-12 rounded bg-white/10 mb-4">
        {error ? (
          <AlertTriangle className="w-6 h-6 text-gold-400" />
        ) : (
          <ShieldCheck className="w-6 h-6 text-civic-300" />
        )}
      </div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gov-300">
        DisasterLink · Sorsogon Province
      </p>
      <h1 className="mt-2 text-lg font-semibold text-white">
        {error ? 'Incident database unavailable' : 'Connecting to the incident database'}
      </h1>
      <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-gov-200">
        {error
          ? error
          : 'Loading community reports, official bulletins and live hazard feeds.'}
      </p>
      {error ? (
        <button
          onClick={() => window.location.reload()}
          className="mt-5 inline-flex items-center gap-2 rounded border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry connection
        </button>
      ) : (
        <span className="mt-5 inline-block w-4 h-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
      )}
      <p className="mt-6 text-[10px] uppercase tracking-[0.14em] text-gov-400">
        {connection === 'offline' ? 'Realtime link offline — retrying' : 'Realtime link ready'}
      </p>
    </div>
  );
}

function AppContent() {
  const { state } = useApp();
  const [activeTab, setActiveTab] = useState('map');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  if (state.loading || state.error) {
    return <BootScreen error={state.error} connection={state.connection} />;
  }

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-slate-100">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onReportClick={() => setShowReportModal(true)}
        onLoginClick={() => setShowLoginModal(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

        <main className="flex-1 overflow-hidden">
          {activeTab === 'map' && (
            <div className="flex h-full">
              {/* Main map — takes 2/3 of the space */}
              <div className="flex-1 min-w-0">
                <DisasterMap />
              </div>
              {/* Live feed panel — takes 1/3 */}
              <div className="hidden md:flex flex-col w-72 lg:w-80 xl:w-96 3xl:w-[30rem] border-l border-slate-200 bg-white overflow-hidden">
                <CommunityFeed compact />
              </div>
            </div>
          )}

          {activeTab === 'feed' && (
            <div className="h-full overflow-hidden">
              <CommunityFeed />
            </div>
          )}

          {activeTab === 'announcements' && (
            <div className="h-full overflow-hidden">
              <AnnouncementPanel />
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="h-full overflow-hidden">
              <GovDashboard />
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {showReportModal && (
        <ReportModal onClose={() => setShowReportModal(false)} />
      )}
      {showLoginModal && (
        <LoginModal onClose={() => setShowLoginModal(false)} />
      )}

      {/* Report detail drawer */}
      <ReportDetailDrawer onNavigateToMap={() => setActiveTab('map')} />

      {/* Toast notifications */}
      <ToastContainer />

      {/* AI Chatbot */}
      <AIChatbot />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
