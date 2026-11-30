import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from 'react';
import { api, tokenStore } from '../lib/api';
import { getSocket } from '../lib/socket';

const AppContext = createContext(null);

const initialState = {
  reports: [],
  announcements: [],
  hazards: [],
  weather: [],
  feeds: [],
  currentUser: null,
  authReady: false,
  loading: true,
  error: null,
  connection: 'connecting',
  lastSync: null,
  activeFilters: {
    types: [],
    statuses: [],
    municipality: '',
    searchQuery: '',
  },
  selectedReport: null,
  detailReportId: null,
  toasts: [],
};

const withFeed = (state, feeds) => (Array.isArray(feeds) ? feeds : state.feeds);

function mergeReports(current, incoming) {
  const byId = new Map(current.map((report) => [report.id, report]));
  incoming.forEach((report) => byId.set(report.id, report));
  return [...byId.values()].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

function mergeAnnouncements(current, incoming) {
  const byId = new Map(current.map((item) => [item.id, item]));
  incoming.forEach((item) => byId.set(item.id, item));
  return [...byId.values()].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

function appReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE': {
      const { reports, announcements, hazards, weather, feeds } = action.payload;
      return {
        ...state,
        reports: Array.isArray(reports) ? reports : state.reports,
        announcements: Array.isArray(announcements) ? announcements : state.announcements,
        hazards: Array.isArray(hazards) ? hazards : state.hazards,
        weather: Array.isArray(weather) ? weather : state.weather,
        feeds: withFeed(state, feeds),
        lastSync: new Date().toISOString(),
        loading: false,
        error: null,
      };
    }

    case 'SNAPSHOT': {
      const { reports, announcements, hazards, weather } = action.payload;
      return {
        ...state,
        reports: Array.isArray(reports) ? mergeReports(state.reports, reports) : state.reports,
        announcements: Array.isArray(announcements)
          ? mergeAnnouncements(state.announcements, announcements)
          : state.announcements,
        hazards: Array.isArray(hazards) ? hazards : state.hazards,
        weather: Array.isArray(weather) ? weather : state.weather,
        lastSync: new Date().toISOString(),
      };
    }

    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'SET_CONNECTION':
      return { ...state, connection: action.payload };
    case 'SET_HAZARDS':
      return { ...state, hazards: action.payload, lastSync: new Date().toISOString() };
    case 'SET_WEATHER':
      return { ...state, weather: action.payload, lastSync: new Date().toISOString() };
    case 'SET_FEEDS':
      return { ...state, feeds: action.payload };

    case 'SET_USER':
      return { ...state, currentUser: action.payload, authReady: true };
    case 'AUTH_READY':
      return { ...state, authReady: true };
    case 'LOGOUT':
      return { ...state, currentUser: null };

    case 'REPORT_CREATED':
      return { ...state, reports: mergeReports(state.reports, [action.payload]) };
    case 'REPORT_UPDATED':
      return {
        ...state,
        reports: state.reports.map((report) =>
          report.id === action.payload.id ? action.payload : report
        ),
        selectedReport:
          state.selectedReport?.id === action.payload.id ? action.payload : state.selectedReport,
      };

    case 'ANNOUNCEMENT_CREATED':
      return {
        ...state,
        announcements: mergeAnnouncements(state.announcements, [action.payload]),
      };

    case 'SET_FILTER':
      return {
        ...state,
        activeFilters: { ...state.activeFilters, ...action.payload },
      };

    case 'CLEAR_FILTERS':
      return {
        ...state,
        activeFilters: { types: [], statuses: [], municipality: '', searchQuery: '' },
      };

    case 'SELECT_REPORT':
      return {
        ...state,
        selectedReport: action.payload,
        activeFilters: { types: [], statuses: [], municipality: '', searchQuery: '' },
      };

    case 'OPEN_DETAIL':
      return { ...state, detailReportId: action.payload };

    case 'CLOSE_DETAIL':
      return { ...state, detailReportId: null };

    case 'ADD_TOAST':
      return { ...state, toasts: [action.payload, ...state.toasts].slice(0, 4) };

    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter((toast) => toast.id !== action.payload) };

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, rawDispatch] = useReducer(appReducer, initialState);

  const notify = useCallback((toast) => {
    rawDispatch({
      type: 'ADD_TOAST',
      payload: { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, ...toast },
    });
  }, []);

  const fail = useCallback(
    (error) =>
      notify({
        kind: 'error',
        title: 'Action could not be completed',
        location: error?.message || 'Unknown error',
        priority: 'high',
      }),
    [notify]
  );

  // ── Actions backed by the API ──────────────────────────────────────────────
  const actions = useMemo(
    () => ({
      async login(credentials) {
        const { token, user } = await api.login(credentials);
        tokenStore.set(token);
        rawDispatch({ type: 'SET_USER', payload: user });
        return user;
      },

      async register(details) {
        const { token, user } = await api.register(details);
        tokenStore.set(token);
        rawDispatch({ type: 'SET_USER', payload: user });
        return user;
      },

      logout() {
        tokenStore.clear();
        rawDispatch({ type: 'LOGOUT' });
      },

      async submitReport(payload) {
        try {
          const { report } = await api.createReport(payload);
          rawDispatch({ type: 'REPORT_CREATED', payload: report });
          return report;
        } catch (error) {
          fail(error);
          throw error;
        }
      },

      async setReportStatus(id, status) {
        try {
          const { report } = await api.updateReportStatus(id, status);
          rawDispatch({ type: 'REPORT_UPDATED', payload: report });
          return report;
        } catch (error) {
          fail(error);
          throw error;
        }
      },

      async voteReport(id) {
        try {
          const { report } = await api.voteReport(id);
          rawDispatch({ type: 'REPORT_UPDATED', payload: report });
          return report;
        } catch (error) {
          fail(error);
          throw error;
        }
      },

      async postAnnouncement(payload) {
        try {
          const { announcement } = await api.createAnnouncement(payload);
          rawDispatch({ type: 'ANNOUNCEMENT_CREATED', payload: announcement });
          notify({
            kind: 'announcement',
            title: announcement.title,
            location: announcement.postedBy,
            priority: announcement.priority,
          });
          return announcement;
        } catch (error) {
          fail(error);
          throw error;
        }
      },
    }),
    [fail, notify]
  );

  // Existing UI dispatches stay synchronous; server-backed mutations are routed
  // through the API so no component needs to know about endpoints.
  const dispatch = useCallback(
    (action) => {
      switch (action.type) {
        case 'ADD_REPORT':
          return actions.submitReport(action.payload);
        case 'VERIFY_REPORT':
          return actions.setReportStatus(action.payload, 'verified');
        case 'REJECT_REPORT':
          return actions.setReportStatus(action.payload, 'false_alarm');
        case 'UPVOTE_REPORT':
          return actions.voteReport(action.payload);
        case 'POST_ANNOUNCEMENT':
          return actions.postAnnouncement(action.payload);
        default:
          rawDispatch(action);
          return undefined;
      }
    },
    [actions]
  );

  // ── Initial load + restored session ────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    api
      .bootstrap()
      .then((data) => {
        if (!cancelled) rawDispatch({ type: 'HYDRATE', payload: data });
      })
      .catch((error) => {
        if (!cancelled) rawDispatch({ type: 'SET_ERROR', payload: error.message });
      });

    if (!tokenStore.get()) {
      rawDispatch({ type: 'AUTH_READY' });
    } else {
      api
        .me()
        .then(({ user }) => {
          if (!cancelled) rawDispatch({ type: 'SET_USER', payload: user });
        })
        .catch(() => tokenStore.clear())
        .finally(() => {
          if (!cancelled) rawDispatch({ type: 'AUTH_READY' });
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Realtime subscription ──────────────────────────────────────────────────
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => rawDispatch({ type: 'SET_CONNECTION', payload: 'live' });
    const onDisconnect = () => rawDispatch({ type: 'SET_CONNECTION', payload: 'offline' });
    const onConnectError = () => rawDispatch({ type: 'SET_CONNECTION', payload: 'offline' });

    const onSnapshot = (data) => rawDispatch({ type: 'SNAPSHOT', payload: data });

    const onNewReport = (report) => {
      rawDispatch({ type: 'REPORT_CREATED', payload: report });
      notify({
        kind: 'report',
        type: report.type,
        title: report.title,
        location: report.location,
        priority: report.priority,
      });
    };

    const onUpdatedReport = (report) => rawDispatch({ type: 'REPORT_UPDATED', payload: report });

    const onNewAnnouncement = (announcement) => {
      rawDispatch({ type: 'ANNOUNCEMENT_CREATED', payload: announcement });
      notify({
        kind: 'announcement',
        title: announcement.title,
        location: announcement.postedBy,
        priority: announcement.priority,
      });
    };

    const onHazards = (hazards) => rawDispatch({ type: 'SET_HAZARDS', payload: hazards });
    const onWeather = (weather) => rawDispatch({ type: 'SET_WEATHER', payload: weather });

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('bootstrap', onSnapshot);
    socket.on('report:new', onNewReport);
    socket.on('report:updated', onUpdatedReport);
    socket.on('announcement:new', onNewAnnouncement);
    socket.on('hazards:updated', onHazards);
    socket.on('weather:updated', onWeather);

    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('bootstrap', onSnapshot);
      socket.off('report:new', onNewReport);
      socket.off('report:updated', onUpdatedReport);
      socket.off('announcement:new', onNewAnnouncement);
      socket.off('hazards:updated', onHazards);
      socket.off('weather:updated', onWeather);
    };
  }, [notify]);

  // ── Derived data ───────────────────────────────────────────────────────────
  const filteredReports = useMemo(
    () =>
      state.reports.filter((report) => {
        const { types, statuses, municipality, searchQuery } = state.activeFilters;

        if (types.length > 0 && !types.includes(report.type)) return false;
        if (statuses.length > 0 && !statuses.includes(report.status)) return false;
        if (municipality && report.municipality !== municipality) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          if (
            !report.title.toLowerCase().includes(q) &&
            !report.description.toLowerCase().includes(q) &&
            !report.location.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      }),
    [state.reports, state.activeFilters]
  );

  const stats = useMemo(() => {
    const reports = state.reports;
    return {
      total: reports.length,
      verified: reports.filter((report) => report.status === 'verified').length,
      unverified: reports.filter((report) => report.status === 'unverified').length,
      falseAlarm: reports.filter((report) => report.status === 'false_alarm').length,
      liveHazards: state.hazards.length,
      byType: Object.fromEntries(
        ['flood', 'landslide', 'fire', 'earthquake', 'typhoon', 'rescue', 'volcanic'].map(
          (type) => [type, reports.filter((report) => report.type === type).length]
        )
      ),
    };
  }, [state.reports, state.hazards]);

  const value = useMemo(
    () => ({ state, dispatch, actions, filteredReports, stats }),
    [state, dispatch, actions, filteredReports, stats]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
