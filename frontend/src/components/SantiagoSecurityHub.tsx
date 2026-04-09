import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Building2, ClipboardCheck, Download, FilePlus2, MapPinned, Pencil, PlusCircle, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { ActionItem, AlertItem, EvidenceRecord, IncidentRecord, SiteSummary, TicketHistoryRecord, apiService } from '../services/apiService';

// ✅ FASE 4: Tipo para sitios dinámicos
type DynamicSite = {
  comuna_code: string;
  comuna_name: string;
  province_code: string;
  province_name: string | null;
  region_code: string;
  region_name: string | null;
  center: [number, number];
  incident_count: number;
};

type SiteCode = string; // ✅ FASE 4: Ahora acepta cualquier comuna_code

type IncidentFormState = {
  id?: string;
  occurred_at: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'closed';
  description: string;
  reporter_name: string;
  comuna_code: string;
  barrio: string;
};

type ActionFormState = {
  id?: string;
  title: string;
  owner_name: string;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'blocked' | 'closed';
  notes: string;
  due_date: string;
  comuna_code: string;
  incident_id: string;
};

type MapSearchResult = {
  display_name: string;
  lat: number;
  lng: number;
};

// ✅ FASE 4: ELIMINADO - Ya no usamos SITE_META hardcodeado
// Ahora los sitios se cargan dinámicamente desde /api/sites/available

const DEFAULT_MAP_CENTER: [number, number] = [-33.4489, -70.6693]; // Fallback inicial
const DEFAULT_SITE_ZOOM = 14;

const COMMUNE_OPTIONS = [
  { code: '13401', name: 'San Bernardo' },
  { code: '13114', name: 'Las Condes' },
  { code: '13101', name: 'Santiago' },
  { code: '13119', name: 'Providencia' },
  { code: '13123', name: 'Vitacura' },
  { code: '13132', name: 'Lo Barnechea' },
  { code: '13113', name: 'Maipú' },
  { code: '13120', name: 'La Reina' },
  { code: '13122', name: 'Ñuñoa' },
];

const CATEGORY_OPTIONS = [
  'Acceso no autorizado',
  'Robo con violencia e intimidación',
  'Amenazas y riñas',
  'Condición insegura',
  'Near miss',
  'Daños',
  'Robo de vehículos y accesorios',
];

function emptyIncidentForm(site: string): IncidentFormState {
  return {
    occurred_at: new Date().toISOString().slice(0, 16),
    category: 'Acceso no autorizado',
    severity: 'medium',
    status: 'open',
    description: '',
    reporter_name: '',
    comuna_code: site,
    barrio: '',
  };
}

function emptyActionForm(site: string): ActionFormState {
  return {
    title: '',
    owner_name: '',
    priority: 'medium',
    status: 'open',
    notes: '',
    due_date: '',
    comuna_code: site,
    incident_id: '',
  };
}

function severityLabel(value: string) {
  if (value === 'high') return 'Alta';
  if (value === 'medium') return 'Media';
  if (value === 'low') return 'Baja';
  return value;
}

function statusLabel(value: string) {
  if (value === 'open') return 'Abierto';
  if (value === 'in_progress') return 'En curso';
  if (value === 'closed') return 'Cerrado';
  if (value === 'blocked') return 'Bloqueado';
  return value;
}

function priorityLabel(value: string) {
  if (value === 'high') return 'Alta';
  if (value === 'medium') return 'Media';
  if (value === 'low') return 'Baja';
  return value;
}

function toneBySeverity(value: string) {
  if (value === 'high') return 'border-red-500/30 bg-red-500/10 text-red-200';
  if (value === 'medium') return 'border-amber-500/30 bg-amber-500/10 text-amber-200';
  return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200';
}

function toneByStatus(value: string) {
  if (value === 'open') return 'border-red-500/30 bg-red-500/10 text-red-200';
  if (value === 'in_progress') return 'border-amber-500/30 bg-amber-500/10 text-amber-200';
  if (value === 'blocked') return 'border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-200';
  return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200';
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('es-CL');
}

function formatShortDate(value?: string | null) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('es-CL');
}

function bytesLabel(size: number) {
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  if (size >= 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${size} B`;
}

function hasCoordinates(item: IncidentRecord): item is IncidentRecord & { lat: number; lng: number } {
  return typeof item.lat === 'number' && Number.isFinite(item.lat) && typeof item.lng === 'number' && Number.isFinite(item.lng);
}


function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const base64 = raw.includes(',') ? raw.split(',')[1] : raw;
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

export default function SantiagoSecurityHub() {
  const [selectedSite, setSelectedSite] = useState<SiteCode>('13101');
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [siteSummaries, setSiteSummaries] = useState<SiteSummary[]>([]);
    const [barrios, setBarrios] = useState<string[]>([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>('');
  const [incidentStatusFilter, setIncidentStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'closed'>('all');
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [ticketHistory, setTicketHistory] = useState<TicketHistoryRecord[]>([]);
  const [ticketCreateMode, setTicketCreateMode] = useState<'incident' | 'action'>('incident');
  const [incidentForm, setIncidentForm] = useState<IncidentFormState>(() => emptyIncidentForm('13101'));
  const [actionForm, setActionForm] = useState<ActionFormState>(() => emptyActionForm('13101'));
  const [loading, setLoading] = useState(true);
  const [savingIncident, setSavingIncident] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [error, setError] = useState<string>('');
  const [mapBootError, setMapBootError] = useState<string>('');
  const [mapReady, setMapReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MapSearchResult[]>([]);
  const [selectedSearchResult, setSelectedSearchResult] = useState<MapSearchResult | null>(null);
  const [searchingMap, setSearchingMap] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [googleMapQuery, setGoogleMapQuery] = useState('Cargando ubicación...');
  
  // ✅ FASE 4: Estado para sitios dinámicos
  const [availableSites, setAvailableSites] = useState<DynamicSite[]>([]);
  const [loadingSites, setLoadingSites] = useState(true);
  
  // ✅ FASE 4: Calcular centro del mapa dinámicamente
  const mapCenter = useMemo(() => {
    if (availableSites.length === 0) return DEFAULT_MAP_CENTER;
    const avgLat = availableSites.reduce((sum, site) => sum + site.center[0], 0) / availableSites.length;
    const avgLng = availableSites.reduce((sum, site) => sum + site.center[1], 0) / availableSites.length;
    return [avgLat, avgLng] as [number, number];
  }, [availableSites]);

  const [mapFocus, setMapFocus] = useState<{ center: [number, number]; zoom: number; label: string }>({
    center: DEFAULT_MAP_CENTER,
    zoom: DEFAULT_SITE_ZOOM,
    label: 'Cargando...',
  });

  const mapRef = useRef<HTMLDivElement | null>(null);
  const ticketDeskRef = useRef<HTMLElement | null>(null);
  const incidentListRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);
  const markerCacheRef = useRef<Record<string, any>>({});

  // ✅ FASE 4: Obtener metadata del sitio seleccionado
  const selectedSiteMeta = useMemo(() => {
    const site = availableSites.find(s => s.comuna_code === selectedSite);
    return site || null;
  }, [selectedSite, availableSites]);

  function focusSite(siteCode: SiteCode) {
    const site = availableSites.find(s => s.comuna_code === siteCode);
    if (!site) return;
    
    setSelectedSite(siteCode);
    setSelectedSearchResult(null);
    setSearchResults([]);
    setSearchError('');
    setGoogleMapQuery(`${site.comuna_name}, ${site.region_name || 'Chile'}`);
    setMapFocus({ center: site.center, zoom: DEFAULT_SITE_ZOOM, label: site.comuna_name });
  }

  function focusAllSitesView() {
    setSelectedSearchResult(null);
    setGoogleMapQuery('Chile - Todos los sitios disponibles');
    setMapFocus({ center: mapCenter, zoom: 11, label: 'Todos los sitios' });
  }

  function openIncidentDesk() {
    resetIncidentForm();
    setTicketCreateMode('incident');
    ticketDeskRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function jumpToIncidentList() {
    incidentListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function searchMapLocation(event: FormEvent) {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    setSearchingMap(true);
    setSearchError('');
    setSearchResults([]);
    setSelectedSearchResult(null);
    setGoogleMapQuery(query);
    setMapFocus({ center: mapCenter, zoom: 15, label: query }); // ✅ FASE 4: Usa mapCenter dinámico
    setSearchingMap(false);
  }

  function selectSearchResult(result: MapSearchResult) {
    setSelectedSearchResult(result);
    setSearchResults([]);
    setSearchError('');
    setGoogleMapQuery(result.display_name);
    setMapFocus({ center: [result.lat, result.lng], zoom: 16, label: result.display_name });
  }

  const realSiteIncidents = useMemo(
    () => incidents.filter((item) => selectedSiteMeta && item.comuna_code === selectedSiteMeta.comuna_code && hasCoordinates(item)),
    [incidents, selectedSiteMeta]
  );

  const siteIncidents = useMemo(
    () => incidents.filter((item) => selectedSiteMeta && item.comuna_code === selectedSiteMeta.comuna_code),
    [incidents, selectedSiteMeta]
  );

  const filteredSiteIncidents = useMemo(
    () => incidentStatusFilter === 'all' ? siteIncidents : siteIncidents.filter((item) => item.status === incidentStatusFilter),
    [incidentStatusFilter, siteIncidents]
  );

  const incidentSummary = useMemo(() => ({
    total: siteIncidents.length,
    open: siteIncidents.filter((item) => item.status === 'open').length,
    in_progress: siteIncidents.filter((item) => item.status === 'in_progress').length,
    closed: siteIncidents.filter((item) => item.status === 'closed').length,
    critical: siteIncidents.filter((item) => item.severity === 'high').length,
  }), [siteIncidents]);

  const openActionsCount = useMemo(
    () => actions.filter((item) => selectedSiteMeta && item.comuna_code === selectedSiteMeta.comuna_code && item.status !== 'closed').length,
    [actions, selectedSiteMeta]
  );

  const siteActions = useMemo(
    () => actions.filter((item) => selectedSiteMeta && item.comuna_code === selectedSiteMeta.comuna_code),
    [actions, selectedSiteMeta]
  );

  const selectedIncident = useMemo(
    () => incidents.find((item) => item.id === selectedIncidentId) || siteIncidents[0] || null,
    [incidents, selectedIncidentId, siteIncidents]
  );

  // ✅ FASE 4: Cargar sitios disponibles desde backend
  useEffect(() => {
    async function loadSites() {
      try {
        setLoadingSites(true);
        const response = await fetch(`${apiService.apiRoot}/sites/available`);
        if (!response.ok) throw new Error('Error al cargar sitios');
        const sites: DynamicSite[] = await response.json();
        setAvailableSites(sites);
        
        // Seleccionar primer sitio disponible
        if (sites.length > 0 && !selectedSite) {
          const firstSite = sites[0];
          setSelectedSite(firstSite.comuna_code);
          setGoogleMapQuery(`${firstSite.comuna_name}, ${firstSite.region_name || 'Chile'}`);
          setMapFocus({ center: firstSite.center, zoom: DEFAULT_SITE_ZOOM, label: firstSite.comuna_name });
        }
      } catch (err) {
        console.error('Error cargando sitios:', err);
        setError('No se pudieron cargar los sitios disponibles');
      } finally {
        setLoadingSites(false);
      }
    }
    loadSites();
  }, []);






  // ✅ FIX: Refresh incremental en lugar de destructivo
  async function refreshData(options: { preserveSelection?: boolean; onlyIncidents?: boolean } = {}) {
    setLoading(true);
    setError('');
    try {
      if (options.onlyIncidents) {
        // Solo refrescar incidentes
        const incidentRows = await apiService.getIncidents(new URLSearchParams({ region_code: '13' }));
        setIncidents(incidentRows);
        
        // Preservar selección si existe
        if (options.preserveSelection && selectedIncidentId) {
          const stillExists = incidentRows.some(item => item.id === selectedIncidentId);
          if (!stillExists) {
            const fallback = selectedSiteMeta
              ? incidentRows.find(item => item.comuna_code === selectedSiteMeta.comuna_code)
              : incidentRows[0];
            setSelectedIncidentId(fallback?.id || '');
          }
        }
      } else {
        // Refresh completo
        const [incidentRows, actionRows, alertRows, summaryRows] = await Promise.all([
          apiService.getIncidents(new URLSearchParams({ region_code: '13' })),
          apiService.getActionItems(),
          apiService.getAlerts(),
          apiService.getSiteSummaries(),
        ]);
        
        setIncidents(incidentRows);
        setActions(actionRows);
        setAlerts(alertRows);
        setSiteSummaries(summaryRows);
        
        // Preservar selección si existe
        if (options.preserveSelection && selectedIncidentId) {
          const stillExists = incidentRows.some(item => item.id === selectedIncidentId);
          if (!stillExists) {
            const fallback = selectedSiteMeta 
              ? incidentRows.find(item => item.comuna_code === selectedSiteMeta.comuna_code)
              : incidentRows[0];
            setSelectedIncidentId(fallback?.id || '');
          }
        } else if (!options.preserveSelection) {
          // Solo cambiar selección si no se pidió preservar
          const fallback = selectedSiteMeta
            ? incidentRows.find(item => item.comuna_code === selectedSiteMeta.comuna_code)
            : incidentRows[0];
          setSelectedIncidentId(fallback?.id || '');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'No se pudo cargar la mesa operativa');
    } finally {
      setLoading(false);
    }
  }

  // ✅ Actualización optimista de incidente en estado local
  function updateIncidentInState(incident: IncidentRecord) {
    setIncidents(prev => {
      const filtered = prev.filter(item => item.id !== incident.id);
      return [...filtered, incident].sort((a, b) => 
        new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
      );
    });
  }

  // ✅ Eliminación optimista de incidente en estado local
  function removeIncidentFromState(id: string) {
    setIncidents(prev => prev.filter(item => item.id !== id));
  }

  // ✅ Actualización optimista de acción en estado local
  function updateActionInState(action: ActionItem) {
    setActions(prev => {
      const filtered = prev.filter(item => item.id !== action.id);
      return [...filtered, action];
    });
  }

  // ✅ Eliminación optimista de acción en estado local
  function removeActionFromState(id: string) {
    setActions(prev => prev.filter(item => item.id !== id));
  }

  async function loadBarrios(comunaCode: string) {
    try {
      const response = await apiService.getBarrios(comunaCode);
      setBarrios(response.barrios || []);
    } catch {
      setBarrios([]);
    }
  }

  async function loadEvidence(incidentId: string) {
    if (!incidentId) {
      setEvidence([]);
      return;
    }
    try {
      const rows = await apiService.getEvidence(incidentId);
      setEvidence(rows);
    } catch {
      setEvidence([]);
    }
  }


  async function loadTicketHistory(ticketType: 'incident' | 'action', ticketId: string) {
    if (!ticketId) {
      setTicketHistory([]);
      return;
    }
    try {
      const rows = await apiService.getTicketHistory(ticketType, ticketId);
      setTicketHistory(rows);
    } catch {
      setTicketHistory([]);
    }
  }

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    loadBarrios(incidentForm.comuna_code);
  }, [incidentForm.comuna_code]);

  useEffect(() => {
    if (selectedIncident?.id) {
      loadEvidence(selectedIncident.id);
      loadTicketHistory('incident', selectedIncident.id);
    } else {
      setEvidence([]);
      setTicketHistory([]);
    }
  }, [selectedIncident?.id]);

  useEffect(() => {
    if (!selectedSiteMeta) return; // Protección: no hacer nada si selectedSiteMeta es null
    
    setIncidentForm((prev) => ({ ...prev, comuna_code: selectedSiteMeta.comuna_code }));
    setActionForm((prev) => ({ ...prev, comuna_code: selectedSiteMeta.comuna_code }));
    const fallback = incidents.find((item) => item.comuna_code === selectedSiteMeta.comuna_code);
    setSelectedIncidentId((current) => {
      if (current && incidents.some((item) => item.id === current && item.comuna_code === selectedSiteMeta.comuna_code)) return current;
      return fallback?.id || '';
    });
  }, [selectedSite, incidents, selectedSiteMeta]);


  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    let retries = 0;

    function bootMap() {
      if (cancelled || mapInstanceRef.current || !mapRef.current) return;
      const leaflet = window.L;
      if (!leaflet) {
        if (retries < 40) {
          retries += 1;
          window.setTimeout(bootMap, 120);
        } else {
          setMapBootError('Leaflet no quedó disponible para montar el mapa.');
        }
        return;
      }

      try {
        const map = leaflet.map(mapRef.current, { zoomControl: true, preferCanvas: true }).setView([-33.48, -70.64], 10);
        leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);
        const layerGroup = leaflet.layerGroup().addTo(map);
        mapInstanceRef.current = map;
        layerGroupRef.current = layerGroup;
        setMapBootError('');
        setMapReady(true);
        window.setTimeout(() => {
          try {
            map.invalidateSize();
          } catch {}
        }, 150);
      } catch (err) {
        console.error('Error booting Leaflet map', err);
        setMapBootError('No se pudo inicializar el mapa operativo.');
        setMapReady(false);
      }
    }

    const raf = window.requestAnimationFrame(bootMap);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      try {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
        }
      } catch {}
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
      markerCacheRef.current = {};
      setMapReady(false);
    };
  }, [loading]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;
    map.setView(mapFocus.center, mapFocus.zoom);
    window.setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {}
    }, 60);
  }, [mapFocus, mapReady]);

  useEffect(() => {
    const leaflet = window.L;
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!leaflet || !map || !group || loading) return;

    group.clearLayers();
    markerCacheRef.current = {};

    const focusRows = realSiteIncidents;

    // ✅ FASE 4: Renderizar sitios dinámicos
    availableSites.forEach((site) => {
      const marker = leaflet.circleMarker(site.center, {
        radius: site.comuna_code === selectedSite ? 10 : 7,
        weight: site.comuna_code === selectedSite ? 3 : 2,
        color: site.comuna_code === selectedSite ? '#00FF85' : '#94a3b8',
        fillColor: site.comuna_code === selectedSite ? '#00FF85' : '#cbd5e1',
        fillOpacity: site.comuna_code === selectedSite ? 0.9 : 0.72,
      });
      marker.bindPopup(`<strong>Reporter · ${site.comuna_name}</strong><br/>${site.region_name || 'Chile'}<br/>${site.incident_count} incidentes`);
      marker.on('click', () => focusSite(site.comuna_code));
      marker.addTo(group);
    });

    if (selectedSearchResult) {
      const marker = leaflet.circleMarker([selectedSearchResult.lat, selectedSearchResult.lng], {
        radius: 9,
        weight: 3,
        color: '#38bdf8',
        fillColor: '#38bdf8',
        fillOpacity: 0.86,
      });
      marker.bindPopup(`<strong>Búsqueda</strong><br/>${selectedSearchResult.display_name}`);
      marker.addTo(group);
    }

    for (const incident of focusRows) {
      const point: [number, number] = [incident.lat as number, incident.lng as number];
      const marker = leaflet.circleMarker(point, {
        radius: incident.id === selectedIncidentId ? 11 : 8,
        weight: incident.id === selectedIncidentId ? 3 : 2,
        color: incident.severity === 'high' ? '#ef4444' : incident.severity === 'medium' ? '#f59e0b' : '#22c55e',
        fillColor: incident.severity === 'high' ? '#ef4444' : incident.severity === 'medium' ? '#f59e0b' : '#22c55e',
        fillOpacity: incident.status === 'closed' ? 0.35 : 0.78,
      });
      marker.bindPopup(`<strong>${incident.category}</strong><br/>${incident.comuna || 'Sin comuna'}${incident.barrio ? ' · ' + incident.barrio : ''}<br/>${severityLabel(incident.severity)} · ${statusLabel(incident.status)}`);
      marker.on('click', () => {
        setSelectedIncidentId(incident.id);
        setMapFocus({ center: point, zoom: 15, label: incident.category });
      });
      marker.addTo(group);
      markerCacheRef.current[incident.id] = marker;
    }

    window.setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {}
    }, 60);
  }, [incidents, selectedIncidentId, selectedSearchResult, selectedSite, selectedSiteMeta, loading, availableSites]); // ✅ FASE 4: Actualizado

  function startIncidentEdit(item: IncidentRecord) {
    setTicketCreateMode('incident');
    setIncidentForm({
      id: item.id,
      occurred_at: item.occurred_at.slice(0, 16),
      category: item.category,
      severity: item.severity,
      status: item.status,
      description: item.description,
      reporter_name: item.reporter_name || '',
      comuna_code: item.comuna_code || selectedSiteMeta?.comuna_code || '13101',
      barrio: item.barrio || '',
    });
    setSelectedIncidentId(item.id);
  }

  function resetIncidentForm() {
    setIncidentForm(emptyIncidentForm(selectedSiteMeta?.comuna_code || '13101'));
    setTicketCreateMode('incident');
  }

  function startActionEdit(item: ActionItem) {
    setTicketCreateMode('action');
    setActionForm({
      id: item.id,
      title: item.title,
      owner_name: item.owner_name,
      priority: item.priority,
      status: item.status,
      notes: item.notes || '',
      due_date: item.due_date || '',
      comuna_code: item.comuna_code || selectedSiteMeta?.comuna_code || '13101',
      incident_id: item.incident_id || '',
    });
  }

  function resetActionForm() {
    setActionForm(emptyActionForm(selectedSiteMeta?.comuna_code || '13101'));
    setTicketCreateMode('action');
  }

  async function submitIncident(event: FormEvent) {
    event.preventDefault();
    setSavingIncident(true);
    setError('');
    try {
      const payload = {
        occurred_at: new Date(incidentForm.occurred_at).toISOString(),
        category: incidentForm.category,
        severity: incidentForm.severity,
        status: incidentForm.status,
        description: incidentForm.description,
        reporter_name: incidentForm.reporter_name || undefined,
        region_code: '13',
        comuna_code: incidentForm.comuna_code,
        barrio: incidentForm.barrio || undefined,
      };
      
      let savedIncident: IncidentRecord;
      if (incidentForm.id) {
        savedIncident = await apiService.updateIncident(incidentForm.id, payload);
      } else {
        savedIncident = await apiService.createIncident(payload);
      }
      
      // ✅ Actualización optimista: agregar/actualizar incidente en estado local
      updateIncidentInState(savedIncident);
      
      // ✅ Mantener foco en el incidente guardado
      setSelectedIncidentId(savedIncident.id);
      
      resetIncidentForm();
      setTicketCreateMode('incident');
      
      // ✅ Refresh parcial preservando selección (en background)
      refreshData({ preserveSelection: true, onlyIncidents: false });
      
    } catch (err: any) {
      setError(err?.message || 'No se pudo guardar el incidente');
    } finally {
      setSavingIncident(false);
    }
  }

  async function removeIncident(id: string) {
    const ok = window.confirm('¿Eliminar este incidente y su evidencia asociada?');
    if (!ok) return;
    
    try {
      // ✅ Eliminación optimista: remover de estado local primero
      removeIncidentFromState(id);
      
      // ✅ Si era el seleccionado, limpiar selección
      if (selectedIncidentId === id) {
        setSelectedIncidentId('');
      }
      
      // Llamar al backend
      await apiService.deleteIncident(id);
      
      // ✅ Refresh parcial preservando selección (en background)
      refreshData({ preserveSelection: true, onlyIncidents: true });
      
    } catch (err: any) {
      setError(err?.message || 'No se pudo eliminar el incidente');
      // ✅ En caso de error, refrescar para restaurar estado correcto
      refreshData({ preserveSelection: true, onlyIncidents: true });
    }
  }

  async function submitAction(event: FormEvent) {
    event.preventDefault();
    setSavingAction(true);
    setError('');
    try {
      const payload = {
        title: actionForm.title,
        owner_name: actionForm.owner_name,
        priority: actionForm.priority,
        status: actionForm.status,
        notes: actionForm.notes || undefined,
        due_date: actionForm.due_date || undefined,
        comuna_code: actionForm.comuna_code,
        incident_id: actionForm.incident_id || undefined,
      };
      
      let savedAction: ActionItem;
      if (actionForm.id) {
        savedAction = await apiService.updateActionItem(actionForm.id, payload);
      } else {
        savedAction = await apiService.createActionItem(payload);
      }
      
      // ✅ Actualización optimista: agregar/actualizar acción en estado local
      updateActionInState(savedAction);
      
      resetActionForm();
      setTicketCreateMode('action');
      
      // ✅ Refresh parcial preservando selección (en background)
      refreshData({ preserveSelection: true });
      
    } catch (err: any) {
      setError(err?.message || 'No se pudo guardar la acción');
    } finally {
      setSavingAction(false);
    }
  }

  async function removeAction(id: string) {
    const ok = window.confirm('¿Eliminar esta acción correctiva?');
    if (!ok) return;
    
    try {
      // ✅ Eliminación optimista: remover de estado local primero
      removeActionFromState(id);
      
      // Llamar al backend
      await apiService.deleteActionItem(id);
      
      // ✅ Refresh parcial preservando selección (en background)
      refreshData({ preserveSelection: true });
      
    } catch (err: any) {
      setError(err?.message || 'No se pudo eliminar la acción');
      // ✅ En caso de error, refrescar para restaurar estado correcto
      refreshData({ preserveSelection: true });
    }
  }

  async function handleEvidenceUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !selectedIncident) return;
    setUploadingEvidence(true);
    setError('');
    try {
      const content_base64 = await toBase64(file);
      await apiService.uploadEvidence(selectedIncident.id, {
        file_name: file.name,
        mime_type: file.type || 'application/octet-stream',
        content_base64,
      });
      await loadEvidence(selectedIncident.id);
    } catch (err: any) {
      setError(err?.message || 'No se pudo subir la evidencia');
    } finally {
      setUploadingEvidence(false);
      event.target.value = '';
    }
  }

  async function removeEvidence(id: string) {
    const ok = window.confirm('¿Eliminar este archivo de evidencia?');
    if (!ok) return;
    try {
      await apiService.deleteEvidence(id);
      if (selectedIncident) await loadEvidence(selectedIncident.id);
    } catch (err: any) {
      setError(err?.message || 'No se pudo eliminar la evidencia');
    }
  }

  if (loading) {
    return <div className="rounded-2xl border border-slate-800 bg-[#111927] p-8 text-slate-300">Cargando Mesa Operativa de Reporter...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-[#111927] p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-[#00FF85]">
              <MapPinned className="h-4 w-4" /> Mesa Operativa · cobertura metropolitana
            </div>
            <h2 className="text-3xl font-bold text-white">Mapa operativo con búsqueda libre</h2>
            <p className="mt-2 max-w-4xl text-sm text-slate-400">Busca cualquier dirección, comuna o punto de interés y trabaja la operación desde una sola mesa, sin accesos rápidos innecesarios.</p>
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>
      ) : null}

      <section className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex items-center gap-2 text-white"><PlusCircle className="h-5 w-5 text-[#00FF85]" /> Acciones principales</div>
            <p className="mt-2 text-sm text-slate-400">Un acceso principal para registrar incidentes y una bandeja visible para revisar qué eventos existen y en qué estado están.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={openIncidentDesk} className="rounded-xl bg-[#00FF85] px-5 py-3 text-sm font-bold text-[#0A0F1C]">+ Crear incidente</button>
            <button type="button" onClick={jumpToIncidentList} className="rounded-xl border border-slate-700 bg-slate-900/40 px-5 py-3 text-sm font-semibold text-slate-200">Ver incidentes reportados</button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
            <div className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Total</div>
            <div className="mt-2 text-2xl font-bold text-white">{incidentSummary.total}</div>
          </div>
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
            <div className="text-[11px] uppercase tracking-[0.16em] text-red-200">Abiertos</div>
            <div className="mt-2 text-2xl font-bold text-white">{incidentSummary.open}</div>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
            <div className="text-[11px] uppercase tracking-[0.16em] text-amber-200">En curso</div>
            <div className="mt-2 text-2xl font-bold text-white">{incidentSummary.in_progress}</div>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="text-[11px] uppercase tracking-[0.16em] text-emerald-200">Cerrados</div>
            <div className="mt-2 text-2xl font-bold text-white">{incidentSummary.closed}</div>
          </div>
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
            <div className="text-[11px] uppercase tracking-[0.16em] text-sky-200">Acciones abiertas</div>
            <div className="mt-2 text-2xl font-bold text-white">{openActionsCount}</div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
          <div className="mb-4 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-white">
              <MapPinned className="h-5 w-5 text-[#00FF85]" />
              <span>Buscador conectado con Google Maps</span>
            </div>
            <form onSubmit={searchMapLocation} className="flex flex-col gap-3 xl:flex-row">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar dirección, comuna o punto de interés"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white"
              />
              <button disabled={searchingMap || !searchQuery.trim()} className="rounded-xl bg-[#00FF85] px-5 py-3 text-sm font-semibold text-[#0A0F1C] disabled:opacity-60">
                {searchingMap ? 'Buscando...' : 'Buscar'}
              </button>
            </form>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-sm text-slate-300">
              <div><span className="font-semibold text-white">Búsqueda activa:</span> {mapFocus.label}</div>
              {searchError ? <div className="mt-2 text-xs text-red-300">{searchError}</div> : null}
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/40">
            <iframe
              title="Reporter Google Maps"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(googleMapQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
              className="h-[520px] w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
            <div className="mb-4 flex items-center gap-2 text-white">
              <ShieldAlert className="h-5 w-5 text-[#00FF85]" />
              <span>Alertas automáticas</span>
            </div>
            <div className="space-y-3">
              {alerts.length ? alerts.map((alert, index) => (
                <div key={`${alert.type}-${index}`} className={`rounded-xl border p-3 ${toneBySeverity(alert.severity)}`}>
                  <div className="text-sm font-semibold">{alert.title}</div>
                  <div className="mt-1 text-xs opacity-90">{alert.description}</div>
                </div>
              )) : <div className="text-sm text-slate-400">Sin alertas automáticas activas.</div>}
            </div>
          </div>
        </div>
      </section>

      <section ref={ticketDeskRef} className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
        <div className="mb-4 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex items-center gap-2 text-white"><PlusCircle className="h-5 w-5 text-[#00FF85]" /> Mesa de tickets</div>
            <p className="mt-2 text-sm text-slate-400">Ahora la creación vive en un solo bloque. Incidencias y planes de acción siguen siendo tickets distintos, pero operan desde la misma mesa y con trazabilidad persistente.</p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900/50 p-1">
            <button type="button" onClick={() => setTicketCreateMode('incident')} className={`rounded-lg px-4 py-2 text-sm font-semibold ${ticketCreateMode === 'incident' ? 'bg-[#00FF85] text-[#0A0F1C]' : 'text-slate-300'}`}>
              Incidencia
            </button>
            <button type="button" onClick={() => setTicketCreateMode('action')} className={`rounded-lg px-4 py-2 text-sm font-semibold ${ticketCreateMode === 'action' ? 'bg-[#00FF85] text-[#0A0F1C]' : 'text-slate-300'}`}>
              Plan de acción
            </button>
          </div>
        </div>

        {ticketCreateMode === 'incident' ? (
          <form onSubmit={submitIncident} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-white"><AlertTriangle className="h-5 w-5 text-[#00FF85]" /> {incidentForm.id ? 'Editar incidencia' : 'Crear incidencia'}</div>
              {incidentForm.id ? <button type="button" onClick={resetIncidentForm} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">Cancelar edición</button> : null}
            </div>
            <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-xs text-slate-400">
              Nuevo correlativo automático: <span className="font-semibold text-white">INCS###</span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <input type="datetime-local" value={incidentForm.occurred_at} onChange={(e) => setIncidentForm((prev) => ({ ...prev, occurred_at: e.target.value }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white" />
              <select value={incidentForm.comuna_code} onChange={(e) => setIncidentForm((prev) => ({ ...prev, comuna_code: e.target.value, barrio: '' }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                {COMMUNE_OPTIONS.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}
              </select>
              <select value={incidentForm.category} onChange={(e) => setIncidentForm((prev) => ({ ...prev, category: e.target.value }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white md:col-span-2">
                {CATEGORY_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
              <select value={incidentForm.severity} onChange={(e) => setIncidentForm((prev) => ({ ...prev, severity: e.target.value as IncidentFormState['severity'] }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                <option value="low">Severidad baja</option>
                <option value="medium">Severidad media</option>
                <option value="high">Severidad alta</option>
              </select>
              <select value={incidentForm.status} onChange={(e) => setIncidentForm((prev) => ({ ...prev, status: e.target.value as IncidentFormState['status'] }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                <option value="open">Abierto</option>
                <option value="in_progress">En curso</option>
                <option value="closed">Cerrado</option>
              </select>
              <select value={incidentForm.barrio} onChange={(e) => setIncidentForm((prev) => ({ ...prev, barrio: e.target.value }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                <option value="">Sin barrio</option>
                {barrios.map((barrio) => <option key={barrio} value={barrio}>{barrio}</option>)}
              </select>
              <input value={incidentForm.reporter_name} onChange={(e) => setIncidentForm((prev) => ({ ...prev, reporter_name: e.target.value }))} placeholder="Reportado por" className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white" />
              <textarea value={incidentForm.description} onChange={(e) => setIncidentForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Describe el incidente, impacto, personas, entorno y acción inicial" className="min-h-[130px] rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white md:col-span-2" />
            </div>
            <button disabled={savingIncident || !incidentForm.description.trim()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00FF85] px-5 py-3 text-sm font-bold text-[#0A0F1C] disabled:opacity-60">
              <Save className="h-4 w-4" /> {savingIncident ? 'Guardando...' : incidentForm.id ? 'Guardar cambios' : 'Crear incidencia'}
            </button>
          </form>
        ) : (
          <form onSubmit={submitAction} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-white"><ClipboardCheck className="h-5 w-5 text-[#00FF85]" /> {actionForm.id ? 'Editar plan de acción' : 'Crear plan de acción'}</div>
              {actionForm.id ? <button type="button" onClick={resetActionForm} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">Cancelar edición</button> : null}
            </div>
            <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-xs text-slate-400">
              Nuevo correlativo automático: <span className="font-semibold text-white">PLACS###</span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <input value={actionForm.title} onChange={(e) => setActionForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Título del plan de acción" className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white md:col-span-2" />
              <input value={actionForm.owner_name} onChange={(e) => setActionForm((prev) => ({ ...prev, owner_name: e.target.value }))} placeholder="Responsable" className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white" />
              <input type="date" value={actionForm.due_date} onChange={(e) => setActionForm((prev) => ({ ...prev, due_date: e.target.value }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white" />
              <select value={actionForm.comuna_code} onChange={(e) => setActionForm((prev) => ({ ...prev, comuna_code: e.target.value }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                {COMMUNE_OPTIONS.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}
              </select>
              <select value={actionForm.priority} onChange={(e) => setActionForm((prev) => ({ ...prev, priority: e.target.value as ActionFormState['priority'] }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                <option value="low">Prioridad baja</option>
                <option value="medium">Prioridad media</option>
                <option value="high">Prioridad alta</option>
              </select>
              <select value={actionForm.status} onChange={(e) => setActionForm((prev) => ({ ...prev, status: e.target.value as ActionFormState['status'] }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                <option value="open">Abierto</option>
                <option value="in_progress">En curso</option>
                <option value="blocked">Bloqueado</option>
                <option value="closed">Cerrado</option>
              </select>
              <select value={actionForm.incident_id} onChange={(e) => setActionForm((prev) => ({ ...prev, incident_id: e.target.value }))} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
                <option value="">Sin vínculo directo</option>
                {siteIncidents.map((incident) => <option key={incident.id} value={incident.id}>{incident.ticket_code || 'INCS---'} · {incident.category}</option>)}
              </select>
              <textarea value={actionForm.notes} onChange={(e) => setActionForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="Notas, bloqueo, proveedor, seguimiento" className="min-h-[130px] rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white md:col-span-2" />
            </div>
            <button disabled={savingAction || !actionForm.title.trim() || !actionForm.owner_name.trim()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00FF85] px-5 py-3 text-sm font-bold text-[#0A0F1C] disabled:opacity-60">
              <Save className="h-4 w-4" /> {savingAction ? 'Guardando...' : actionForm.id ? 'Guardar cambios' : 'Crear plan de acción'}
            </button>
          </form>
        )}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1fr_0.9fr]">
        <div ref={incidentListRef} className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
          <div className="mb-4 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-white"><AlertTriangle className="h-5 w-5 text-[#00FF85]" /> Incidentes reportados</div>
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <p className="text-sm text-slate-400">Vista rápida de eventos registrados en la sede activa, con filtro por estado para abrir o cerrar conversación sin perder tiempo.</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'all', label: `Todos (${incidentSummary.total})` },
                  { key: 'open', label: `Abiertos (${incidentSummary.open})` },
                  { key: 'in_progress', label: `En curso (${incidentSummary.in_progress})` },
                  { key: 'closed', label: `Cerrados (${incidentSummary.closed})` },
                ].map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => setIncidentStatusFilter(filter.key as 'all' | 'open' | 'in_progress' | 'closed')}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold ${incidentStatusFilter === filter.key ? 'bg-[#00FF85] text-[#0A0F1C]' : 'border border-slate-700 bg-slate-900/40 text-slate-300'}`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {filteredSiteIncidents.length ? filteredSiteIncidents.map((incident) => (
              <div key={incident.id} className={`rounded-2xl border p-4 ${selectedIncident?.id === incident.id ? 'border-[#00FF85]' : 'border-slate-800'} bg-slate-900/50`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-1 text-xs ${toneBySeverity(incident.severity)}`}>{severityLabel(incident.severity)}</span>
                  <span className={`rounded-full border px-2 py-1 text-xs ${toneByStatus(incident.status)}`}>{statusLabel(incident.status)}</span>
                  <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">{incident.barrio || incident.comuna || 'Sin ubicación'}</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-white">{incident.category}</div>
                  <div className="rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-2 py-1 text-[11px] font-semibold text-[#00FF85]">{incident.ticket_code || 'INCS---'}</div>
                </div>
                <div className="mt-1 text-sm text-slate-400">{incident.description}</div>
                <div className="mt-2 text-xs text-slate-500">{formatDate(incident.occurred_at)} · {incident.reporter_name || 'Sin reportante'}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => setSelectedIncidentId(incident.id)} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200">Ver detalle</button>
                  <button onClick={() => startIncidentEdit(incident)} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200"><Pencil className="h-3.5 w-3.5" /> Editar</button>
                  <button onClick={() => removeIncident(incident.id)} className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-200"><Trash2 className="h-3.5 w-3.5" /> Eliminar</button>
                </div>
              </div>
            )) : <div className="text-sm text-slate-400">No hay incidentes para el filtro seleccionado en esta sede.</div>}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
          <div className="mb-4 flex items-center gap-2 text-white"><ClipboardCheck className="h-5 w-5 text-[#00FF85]" /> Acciones correctivas del sitio</div>
          <div className="space-y-3">
            {siteActions.length ? siteActions.map((action) => (
              <div key={action.id} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-1 text-xs ${toneBySeverity(action.priority)}`}>{priorityLabel(action.priority)}</span>
                  <span className={`rounded-full border px-2 py-1 text-xs ${toneByStatus(action.status)}`}>{statusLabel(action.status)}</span>
                  {action.due_date ? <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">Vence {formatShortDate(action.due_date)}</span> : null}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-white">{action.title}</div>
                  <div className="rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-2 py-1 text-[11px] font-semibold text-[#00FF85]">{action.ticket_code || 'PLACS---'}</div>
                </div>
                <div className="mt-1 text-sm text-slate-400">Responsable: {action.owner_name}</div>
                {action.incident_ticket_code ? <div className="mt-1 text-xs text-slate-500">Asociado a {action.incident_ticket_code}</div> : null}
                {action.notes ? <div className="mt-1 text-sm text-slate-500">{action.notes}</div> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => startActionEdit(action)} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200"><Pencil className="h-3.5 w-3.5" /> Editar</button>
                  <button onClick={() => removeAction(action.id)} className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-200"><Trash2 className="h-3.5 w-3.5" /> Eliminar</button>
                </div>
              </div>
            )) : <div className="text-sm text-slate-400">No hay acciones correctivas para esta sede.</div>}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
          <div className="mb-4 flex items-center gap-2 text-white"><FilePlus2 className="h-5 w-5 text-[#00FF85]" /> Evidencia del incidente seleccionado</div>
          {selectedIncident ? (
            <>
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-white">{selectedIncident.category}</div>
                  <div className="rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-2 py-1 text-[11px] font-semibold text-[#00FF85]">{selectedIncident.ticket_code || 'INCS---'}</div>
                </div>
                <div className="mt-1 text-xs text-slate-400">{selectedIncident.comuna || 'Sin comuna'}{selectedIncident.barrio ? ` · ${selectedIncident.barrio}` : ''}</div>
                <div className="mt-1 text-xs text-slate-500">{formatDate(selectedIncident.occurred_at)}</div>
              </div>
              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#00FF85] px-4 py-3 text-sm font-bold text-[#0A0F1C]">
                <FilePlus2 className="h-4 w-4" /> {uploadingEvidence ? 'Subiendo...' : 'Agregar archivo'}
                <input type="file" className="hidden" onChange={handleEvidenceUpload} />
              </label>
              <div className="mt-4 space-y-3">
                {evidence.length ? evidence.map((item) => (
                  <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
                    <div className="text-sm font-semibold text-white">{item.file_name}</div>
                    <div className="mt-1 text-xs text-slate-400">{bytesLabel(item.file_size)} · {formatDate(item.uploaded_at)}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={apiService.getEvidenceDownloadUrl(item.id)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200"><Download className="h-3.5 w-3.5" /> Descargar</a>
                      <button onClick={() => removeEvidence(item.id)} className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-200"><Trash2 className="h-3.5 w-3.5" /> Eliminar</button>
                    </div>
                  </div>
                )) : <div className="text-sm text-slate-400">Este incidente aún no tiene evidencia adjunta.</div>}
              </div>

              <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="mb-3 text-sm font-semibold text-white">Historial del ticket</div>
                <div className="space-y-3">
                  {ticketHistory.length ? ticketHistory.map((entry) => (
                    <div key={entry.id} className="rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-slate-700 px-2 py-1 text-[11px] text-slate-300">{entry.ticket_code}</span>
                        {entry.related_ticket_code ? <span className="rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-2 py-1 text-[11px] text-[#00FF85]">Relacionado: {entry.related_ticket_code}</span> : null}
                      </div>
                      <div className="mt-2 text-sm text-white">{entry.description}</div>
                      <div className="mt-1 text-xs text-slate-500">{formatDate(entry.created_at)}</div>
                    </div>
                  )) : <div className="text-sm text-slate-400">Este ticket aún no registra eventos en su historial.</div>}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400">Selecciona un incidente del mapa o la lista para gestionar su evidencia.</div>
          )}
        </div>
      </section>
    </div>
  );
}
