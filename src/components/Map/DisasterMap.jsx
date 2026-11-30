import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircle, XCircle, Clock, MapPin, User, ThumbsUp, Filter, X, Layers, Building2, Radio, ExternalLink, Wind } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DISASTER_TYPES, STATUSES, MUNICIPALITIES } from '../../data/constants';
import { EVAC_CENTERS } from '../../data/evacCenters';
import { BASEMAPS, IMAGERY, WINDY_OVERLAYS, windyEmbedUrl, WINDY_SITE_URL } from '../../config/mapConfig';

const SORSOGON_CENTER = [12.85, 123.98];
const SORSOGON_ZOOM = 10;

function createDisasterIcon(report) {
  const dt = DISASTER_TYPES[report.type];
  const isFalse = report.status === 'false_alarm';
  const isVerified = report.status === 'verified';
  const color = isFalse ? '#9ca3af' : (dt?.color || '#6b7280');
  const size = isVerified ? 30 : 24;
  const bg = isFalse ? '#d1d5db' : isVerified ? color : color + '55';
  const border = isFalse ? '#9ca3af' : isVerified ? 'white' : color;
  const borderStyle = (isVerified || isFalse) ? 'solid' : 'dashed';
  const opacity = isFalse ? 0.5 : 1;
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;background:${bg};border:${isVerified ? '3px' : '2px'} ${borderStyle} ${border};border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.3);opacity:${opacity};display:flex;align-items:center;justify-content:center;font-size:${Math.round(size * 0.52)}px;line-height:1;">${dt?.icon || '⚠️'}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2) - 2],
  });
}

function createEvacIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:26px;height:26px;background:#1f776e;border:2px solid white;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1;">🏥</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -15],
  });
}

const SEVERITY_COLORS = {
  critical: '#b91c1c',
  high: '#d97706',
  medium: '#1f4275',
  low: '#64748b',
};

function createHazardIcon(hazard) {
  const dt = DISASTER_TYPES[hazard.type];
  const color = SEVERITY_COLORS[hazard.severity] || SEVERITY_COLORS.medium;
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:26px;height:26px;background:#fff;border:2px solid ${color};border-radius:4px;box-shadow:0 2px 8px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;font-size:13px;line-height:1;">${dt?.icon || '⚠️'}<span style="position:absolute;top:-4px;right:-4px;width:8px;height:8px;border-radius:50%;background:${color};border:1.5px solid #fff;"></span></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -16],
  });
}

const createClusterIcon = (cluster) => {
  const count = cluster.getChildCount();
  const size = count >= 10 ? 44 : count >= 5 ? 40 : 36;
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;background:#1f4275;border:2px solid white;border-radius:50%;box-shadow:0 2px 10px rgba(31,66,117,0.45);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:${count >= 10 ? 12 : 13}px;">${count}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const EVAC_ICON = createEvacIcon();

function WindyPanel({ onClose }) {
  const [overlay, setOverlay] = useState('wind');

  return (
    <div className="absolute top-[3.75rem] right-3 z-20 w-[26rem] max-w-[calc(100vw-2rem)] bg-white rounded-md shadow-panel border border-slate-200 overflow-hidden slide-down">
      <div className="flex items-start justify-between px-3.5 py-2.5 bg-gov-950 text-white">
        <div className="flex items-center gap-2">
          <Wind className="w-3.5 h-3.5 text-civic-300" />
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.1em]">Windy weather</p>
            <p className="text-[9.5px] text-gov-300">Live ECMWF model · Sorsogon Province</p>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close weather panel" className="p-0.5 text-gov-300 hover:text-white transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex gap-1 px-2.5 py-2 border-b border-slate-200 bg-slate-50 overflow-x-auto">
        {WINDY_OVERLAYS.map(option => (
          <button
            key={option.id}
            onClick={() => setOverlay(option.id)}
            className={`rounded px-2 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
              overlay === option.id
                ? 'bg-civic-700 text-white'
                : 'bg-white border border-slate-300 text-slate-600 hover:border-slate-400'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <iframe
        key={overlay}
        title={`Windy ${overlay} forecast map`}
        src={windyEmbedUrl(overlay)}
        className="w-full h-[20rem] border-0 bg-slate-100"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />

      <div className="flex items-center justify-between px-3.5 py-2 border-t border-slate-200">
        <span className="text-[10px] text-slate-500">Source: Windy.com · ECMWF</span>
        <a
          href={WINDY_SITE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-gov-700 hover:underline"
        >
          Open full map <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => { map.setView(center, SORSOGON_ZOOM); }, [center, map]);
  return null;
}

function FlyToReport() {
  const { state } = useApp();
  const map = useMap();
  const { selectedReport } = state;
  useEffect(() => {
    if (selectedReport?.coordinates) {
      map.flyTo(selectedReport.coordinates, 15, { animate: true, duration: 1.2 });
    }
  }, [selectedReport, map]);
  return null;
}

function SmartMarker({ report }) {
  const { state } = useApp();
  const markerRef = useRef(null);
  useEffect(() => {
    if (state.selectedReport?.id === report.id && markerRef.current) {
      const timer = setTimeout(() => { markerRef.current?.openPopup(); }, 1350);
      return () => clearTimeout(timer);
    }
  }, [state.selectedReport, report.id]);

  const dt = DISASTER_TYPES[report.type];
  const s = STATUSES[report.status];
  const statusIcon = report.status === 'verified'
    ? '✅' : report.status === 'false_alarm' ? '❌' : '⏳';

  return (
    <Marker
      ref={markerRef}
      position={report.coordinates}
      icon={createDisasterIcon(report)}
    >
      <Popup className="custom-map-popup" maxWidth={300}>
        <div className="text-sm">
          <div
            className="pl-3 pr-9 py-2 rounded-t-lg flex items-center justify-between gap-2"
            style={{ backgroundColor: dt?.lightColor || '#f3f4f6' }}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-lg">{dt?.icon}</span>
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: dt?.textColor }}>
                {dt?.label}
              </span>
            </div>
            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${s?.tailwind.bg} ${s?.tailwind.text} ${s?.tailwind.border}`}>
              {statusIcon} {s?.label}
            </span>
          </div>
          <div className="px-3 py-2.5 bg-white rounded-b-lg">
            <p className="font-semibold text-gov-950 text-sm leading-tight mb-1">{report.title}</p>
            <p className="text-xs text-slate-600 leading-relaxed mb-2 line-clamp-3">{report.description}</p>
            <div className="flex flex-col gap-1 text-[11px] text-slate-500 border-t border-slate-100 pt-2">
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3 flex-shrink-0" />{report.location}</span>
              <span className="flex items-center gap-1"><User className="w-3 h-3 flex-shrink-0" />{report.reportedBy}</span>
              <span className="flex items-center gap-1"><Clock className="w-3 h-3 flex-shrink-0" />{formatDistanceToNow(new Date(report.timestamp), { addSuffix: true })}</span>
              <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3 flex-shrink-0" />{report.upvotes} upvotes</span>
            </div>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export default function DisasterMap() {
  const { filteredReports, state, dispatch } = useApp();
  const { activeFilters } = state;
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [mapStyle, setMapStyle] = useState('street');
  const [showEvacCenters, setShowEvacCenters] = useState(false);
  const [showLiveAlerts, setShowLiveAlerts] = useState(true);
  const [showWindy, setShowWindy] = useState(false);
  const basemap = BASEMAPS[mapStyle] || BASEMAPS.street;

  const toggleTypeFilter = (typeId) => {
    const curr = activeFilters.types;
    dispatch({ type: 'SET_FILTER', payload: { types: curr.includes(typeId) ? curr.filter(t => t !== typeId) : [...curr, typeId] } });
  };
  const toggleStatusFilter = (statusId) => {
    const curr = activeFilters.statuses;
    dispatch({ type: 'SET_FILTER', payload: { statuses: curr.includes(statusId) ? curr.filter(s => s !== statusId) : [...curr, statusId] } });
  };
  const hasActiveFilters = activeFilters.types.length > 0 || activeFilters.statuses.length > 0 || activeFilters.municipality;

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={SORSOGON_CENTER}
        zoom={SORSOGON_ZOOM}
        zoomControl={false}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
      >
        <TileLayer url={basemap.url} attribution={basemap.attribution} />
        <ZoomControl position="bottomright" />
        <FlyToReport />

        {/* Clustered incident markers */}
        <MarkerClusterGroup
          chunkedLoading
          iconCreateFunction={createClusterIcon}
          maxClusterRadius={50}
          spiderfyOnMaxZoom
          showCoverageOnHover={false}
          zoomToBoundsOnClick
        >
          {filteredReports.map(report =>
            report.coordinates ? <SmartMarker key={report.id} report={report} /> : null
          )}
        </MarkerClusterGroup>

        {/* Live official alerts — USGS earthquakes + GDACS, ingested server-side */}
        {showLiveAlerts && state.hazards.map(hazard =>
          hazard.coordinates ? (
            <Marker key={hazard.id} position={hazard.coordinates} icon={createHazardIcon(hazard)}>
              <Popup maxWidth={280}>
                <div className="p-1">
                  <div className="mb-1 flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-gold-600" />
                    <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-gold-700">
                      {hazard.source === 'usgs' ? 'USGS live feed' : 'GDACS live feed'}
                    </span>
                  </div>
                  <p className="text-sm font-bold leading-tight text-gov-950">{hazard.title}</p>
                  <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-600">
                    <p className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" />{hazard.place || hazard.coordinates.join(', ')}</p>
                    {hazard.magnitude != null && (
                      <p>Magnitude <strong>{hazard.magnitude.toFixed(1)}</strong> · depth {Math.round(hazard.depthKm || 0)} km</p>
                    )}
                    <p className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {formatDistanceToNow(new Date(hazard.startedAt || hazard.fetchedAt), { addSuffix: true })}
                    </p>
                  </div>
                  {hazard.url && (
                    <a
                      href={hazard.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-gov-700 hover:underline"
                    >
                      Official source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </Popup>
            </Marker>
          ) : null
        )}

        {/* Evacuation center markers (not clustered) */}
        {showEvacCenters && EVAC_CENTERS.map(ec => (
          <Marker key={ec.id} position={ec.coordinates} icon={EVAC_ICON}>
            <Popup maxWidth={240}>
              <div className="p-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xl">🏥</span>
                  <div>
                    <p className="font-bold text-sm text-civic-900 leading-tight">{ec.name}</p>
                    <p className="text-[10px] text-civic-700 font-semibold uppercase tracking-wide">Evacuation Center</p>
                  </div>
                </div>
                <div className="text-xs text-slate-600 space-y-0.5">
                  <p className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" />{ec.address}</p>
                  <p className="flex items-center gap-1"><Building2 className="w-3 h-3 text-slate-400" />Capacity: ~{ec.capacity.toLocaleString()} persons</p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Map command bar */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
        <button
          onClick={() => setShowFilterPanel(v => !v)}
          className={`flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-semibold shadow-card transition-colors ${
            showFilterPanel || hasActiveFilters
              ? 'bg-gov-800 text-white border-gov-800'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          Filters
          {hasActiveFilters && (
            <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold tabular ${
              showFilterPanel || hasActiveFilters ? 'bg-white/20 text-white' : 'bg-gov-100 text-gov-800'
            }`}>
              {activeFilters.types.length + activeFilters.statuses.length + (activeFilters.municipality ? 1 : 0)}
            </span>
          )}
        </button>

        <button
          onClick={() => setShowEvacCenters(v => !v)}
          title="Toggle evacuation centers"
          className={`flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-semibold shadow-card transition-colors ${
            showEvacCenters
              ? 'bg-civic-700 text-white border-civic-700'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Evac Centers</span>
        </button>

        <button
          onClick={() => setShowLiveAlerts(v => !v)}
          title="Toggle live official alerts (USGS / GDACS)"
          className={`flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-semibold shadow-card transition-colors ${
            showLiveAlerts
              ? 'bg-gold-600 text-white border-gold-600'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Live Alerts</span>
          <span className={`inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold tabular ${
            showLiveAlerts ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {state.hazards.length}
          </span>
        </button>

        <button
          onClick={() => setShowWindy(v => !v)}
          title="Open the Windy weather overlay (wind, rain, temperature, waves)"
          className={`flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-semibold shadow-card transition-colors ${
            showWindy
              ? 'bg-civic-700 text-white border-civic-700'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Wind className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Windy Weather</span>
        </button>
      </div>

      {/* Basemap switcher */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-0.5 bg-white border border-slate-300 rounded-md p-0.5 shadow-card">
        {(['street', 'satellite', 'topo']).map(style => (
          <button
            key={style}
            onClick={() => setMapStyle(style)}
            className={`flex items-center gap-1 px-2 h-8 rounded text-[11px] font-semibold capitalize transition-colors ${
              mapStyle === style ? 'bg-gov-800 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span className="hidden sm:inline">{BASEMAPS[style].label}</span>
          </button>
        ))}
      </div>

      {/* Windy weather overlay */}
      {showWindy && <WindyPanel onClose={() => setShowWindy(false)} />}

      {/* Filter panel */}
      {showFilterPanel && (
        <div className="absolute top-14 left-3 z-10 w-[17rem] bg-white rounded-md shadow-panel border border-slate-200 overflow-hidden slide-down">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200 bg-slate-50">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600">Filter Map</p>
            <button
              onClick={() => setShowFilterPanel(false)}
              aria-label="Close filters"
              className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 space-y-3.5">
            <div>
              <p className="dl-eyebrow mb-2">Hazard Type</p>
              <div className="flex flex-wrap gap-1">
                {Object.values(DISASTER_TYPES).map(dt => (
                  <button
                    key={dt.id}
                    onClick={() => toggleTypeFilter(dt.id)}
                    className={`flex items-center gap-1 rounded border px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                      activeFilters.types.includes(dt.id)
                        ? 'border-transparent text-white'
                        : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'
                    }`}
                    style={activeFilters.types.includes(dt.id) ? { backgroundColor: dt.color } : {}}
                  >
                    <span className="leading-none">{dt.icon}</span> {dt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="dl-eyebrow mb-2">Status</p>
              <div className="flex gap-1 flex-wrap">
                {Object.values(STATUSES).map(s => (
                  <button
                    key={s.id}
                    onClick={() => toggleStatusFilter(s.id)}
                    className={`rounded border px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                      activeFilters.statuses.includes(s.id)
                        ? `${s.tailwind.bg} ${s.tailwind.text} ${s.tailwind.border}`
                        : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="dl-eyebrow mb-2">Municipality</p>
              <select
                value={activeFilters.municipality}
                onChange={e => dispatch({ type: 'SET_FILTER', payload: { municipality: e.target.value } })}
                className="w-full text-xs border border-slate-300 rounded px-2 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-gov-600 focus:ring-1 focus:ring-gov-600/20"
              >
                <option value="">All municipalities</option>
                {MUNICIPALITIES.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <button
              onClick={() => dispatch({ type: 'CLEAR_FILTERS' })}
              className="w-full border-t border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-red-700 transition-colors"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-10 left-3 z-10 bg-white/95 backdrop-blur rounded-md shadow-panel border border-slate-200 w-[11.5rem] overflow-hidden">
        <p className="px-2.5 py-1.5 border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
          Map Legend
        </p>
        <div className="p-2.5 space-y-1">
          {Object.values(DISASTER_TYPES).map(dt => (
            <div key={dt.id} className="flex items-center gap-2">
              <span className="flex-shrink-0 w-2.5 h-2.5 rounded-full" style={{ backgroundColor: dt.color }} />
              <span className="text-[10.5px] text-slate-700 leading-tight">{dt.label}</span>
            </div>
          ))}
          <div className="border-t border-slate-100 pt-1 mt-1 space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex-shrink-0 w-2.5 h-2.5 rounded-full border border-dashed border-slate-400 bg-slate-200/70" />
              <span className="text-[10.5px] text-slate-500">Awaiting verification</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex-shrink-0 w-2.5 h-2.5 rounded-full border-2 border-white bg-slate-300 ring-1 ring-slate-300" />
              <span className="text-[10.5px] text-slate-500">False alarm</span>
            </div>
            {showLiveAlerts && (
              <div className="flex items-center gap-2">
                <span className="flex-shrink-0 w-2.5 h-2.5 rounded-sm border border-gold-600 bg-white" />
                <span className="text-[10.5px] text-slate-500">Live official alert</span>
              </div>
            )}
            {showEvacCenters && (
              <div className="flex items-center gap-2">
                <span className="flex-shrink-0 w-2.5 h-2.5 rounded-sm bg-civic-600" />
                <span className="text-[10.5px] text-slate-500">Evacuation center</span>
              </div>
            )}
          </div>
        </div>
        <div className="border-t border-slate-200 px-2.5 py-1.5 bg-slate-50">
          <p className="text-[9px] leading-snug text-slate-500">
            {IMAGERY.year} imagery · {IMAGERY.provider}
            <br />
            <span className="text-slate-400">Refreshed monthly ({IMAGERY.monthLabel})</span>
          </p>
        </div>
      </div>

      {/* Incident counter */}
      <div className="absolute bottom-10 right-3 z-10 bg-gov-900 border border-gov-800 text-white rounded-md shadow-panel px-3 py-2 min-w-[5.5rem]">
        <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-gov-200">Showing</p>
        <p className="mt-0.5 text-xl font-bold leading-none tabular">{filteredReports.length}</p>
        <p className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.1em] text-gov-200">
          incident{filteredReports.length !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
}
