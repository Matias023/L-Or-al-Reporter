import type { Snapshot, Report } from '../lib/database.types';
import { toast } from 'react-hot-toast';

export interface DashboardData {
  current: {
    ups_autonomy: number;
    network_latency: number;
    temperature: number;
    security_incidents: number;
  };
  history: Snapshot[];
}

export interface IncidentRecord {
  id: string;
  ticket_code?: string;
  occurred_at: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'closed';
  description: string;
  reporter_name?: string | null;
  region_code?: string | null;
  province_code?: string | null;
  comuna_code?: string | null;
  barrio?: string | null;
  lat?: number | null;
  lng?: number | null;
  region?: string | null;
  province?: string | null;
  comuna?: string | null;
}

export interface ActionItem {
  id: string;
  ticket_code?: string;
  incident_id?: string | null;
  title: string;
  owner_name: string;
  due_date?: string | null;
  status: 'open' | 'in_progress' | 'blocked' | 'closed';
  priority: 'low' | 'medium' | 'high';
  notes?: string | null;
  comuna_code?: string | null;
  comuna?: string | null;
  barrio?: string | null;
  incident_ticket_code?: string | null;
  incident_category?: string | null;
  incident_severity?: string | null;
  incident_status?: string | null;
  incident_description?: string | null;
}

export interface AnalyticsResponse {
  kpis: {
    total: number;
    abiertos: number;
    criticos: number;
    promedio_diario: number;
    ultima_semana_pct: number;
    ultimos_28_pct: number;
    ytd_pct: number;
  };
  top_categories: { category: string; count: number; pct: number }[];
  top_comunas: { comuna: string; count: number }[];
  breakdown: {
    status: { key: string; count: number }[];
    severity: { key: string; count: number }[];
  };
  latest: IncidentRecord[];
  series_daily: { day: string; count: number }[];
}

export interface AlertItem {
  type: 'critical_incident' | 'overdue_action' | 'hotspot' | 'geofence_event';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  incident_id?: string;
  action_id?: string;
  comuna_code?: string;
  count?: number;
  occurred_at?: string;
  due_date?: string;
}

export interface SiteSummary {
  key: string;
  site_name: string;
  comuna_code: string;
  incidents: {
    total: number;
    abiertos: number;
    criticos: number;
  };
  actions: {
    total: number;
    abiertas: number;
    vencidas: number;
  };
  trend: { day: string; count: number }[];
}

export interface GeofenceZone {
  id: string;
  site_key: string;
  comuna_code: string;
  zone_name: string;
  zone_type: 'restricted_access' | 'loading_operation' | 'technical_room' | 'truck_yard' | 'maintenance_work';
  severity: 'low' | 'medium' | 'high';
  color: string;
  geometry: [number, number][];
  schedule?: { start?: string; end?: string; weekdays?: number[] } | null;
  allowed_profiles: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  comuna?: string | null;
}

export interface GeofenceEvent {
  id: string;
  zone_id: string;
  site_key: string;
  comuna_code: string;
  event_type: 'entry' | 'exit' | 'dwell' | 'after_hours' | 'unauthorized_access';
  severity: 'low' | 'medium' | 'high';
  subject_name?: string | null;
  subject_type: 'persona' | 'vehiculo' | 'contratista' | 'visita';
  source: 'manual_qr' | 'manual_guard' | 'gps' | 'access_control';
  notes?: string | null;
  occurred_at: string;
  status: 'open' | 'reviewed' | 'closed';
  zone_name?: string;
  zone_type?: GeofenceZone['zone_type'];
  color?: string;
  zone_geometry?: [number, number][];
  allowed_profiles?: string[];
  comuna?: string | null;
}

export interface GeofenceSiteSummary {
  key: string;
  comuna_code: string;
  site_name: string;
  zones: { total: number; active: number };
  events: { total: number; abiertas: number; criticas: number };
  top_event_types: { event_type: GeofenceEvent['event_type']; count: number }[];
}



export interface BellaChatResponse {
  assistant_name: string;
  answer: string;
  suggestions: string[];
  context: {
    incidents_open: number;
    incidents_critical: number;
    actions_overdue: number;
    alerts_active: number;
  };
  generated_at: string;
}

export interface TicketHistoryRecord {
  id: string;
  ticket_type: 'incident' | 'action';
  ticket_id: string;
  ticket_code: string;
  event_type: string;
  description: string;
  related_ticket_type?: 'incident' | 'action' | null;
  related_ticket_id?: string | null;
  related_ticket_code?: string | null;
  created_at: string;
}

export interface EvidenceRecord {
  id: string;
  incident_id: string;
  file_name: string;
  mime_type?: string | null;
  file_size: number;
  uploaded_at: string;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || (window.location.protocol === 'file:' ? 'http://127.0.0.1:3001' : 'http://localhost:3001');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {});
  if (!headers.has('Content-Type') && init?.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Agregar token JWT si existe
  const token = localStorage.getItem('auth_token');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });

    // Si recibimos 401 (no autorizado), redirigir a login
    if (res.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_email');
      localStorage.removeItem('user_role');
      toast.error('Sesión expirada. Por favor, inicia sesión nuevamente.');
      window.location.href = '/login';
      throw new Error('Sesión expirada');
    }

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let errorMessage = `Error ${res.status}`;
      
      try {
        const errorData = JSON.parse(text);
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        errorMessage = text || res.statusText || errorMessage;
      }
      
      throw new Error(errorMessage);
    }

    if (res.status === 204) {
      return undefined as T;
    }

    return (await res.json()) as T;
  } catch (error) {
    // Si es un error de red (fetch failed)
    if (error instanceof TypeError && error.message.includes('fetch')) {
      toast.error('Error de conexión. Verifica tu conexión a internet.');
      throw new Error('Error de conexión con el servidor');
    }
    throw error;
  }
}

export const apiService = {
  getBaseUrl(): string {
    return API_BASE_URL;
  },

  async getDashboardData(): Promise<DashboardData> {
    return request<DashboardData>('/api/dashboard');
  },

  async chatWithBella(payload: { 
    message: string; 
    context?: { active_tab?: 'home' | 'operations' | 'analytics' | 'technical' | 'history' };
    history?: { role: 'user' | 'assistant'; content: string }[];
  }): Promise<BellaChatResponse> {
    return request<BellaChatResponse>('/api/chat/bella', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async saveSnapshot(snapshot: {
    ups_autonomy: number;
    network_latency: number;
    temperature: number;
    security_incidents: number;
  }): Promise<void> {
    await request<void>('/api/snapshots', {
      method: 'POST',
      body: JSON.stringify(snapshot),
    });
  },

  async saveReport(report: {
    report_date: string;
    shift: string;
    narrative: string;
    reporter_name: string;
    ups_autonomy_avg: number;
    network_latency_avg: number;
    temperature_avg: number;
    security_incidents_total: number;
  }): Promise<void> {
    await request<void>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(report),
    });
  },

  async getReports(): Promise<Report[]> {
    return request<Report[]>('/api/reports');
  },

  async getAnalytics(params?: URLSearchParams): Promise<AnalyticsResponse> {
    const suffix = params ? `?${params.toString()}` : '';
    return request<AnalyticsResponse>(`/api/analytics${suffix}`);
  },

  async getIncidents(params?: URLSearchParams): Promise<IncidentRecord[]> {
    const suffix = params ? `?${params.toString()}` : '';
    return request<IncidentRecord[]>(`/api/incidents${suffix}`);
  },

  async createIncident(payload: Partial<IncidentRecord> & { category: string; description: string }): Promise<IncidentRecord> {
    return request<IncidentRecord>('/api/incidents', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateIncident(id: string, payload: Partial<IncidentRecord>): Promise<IncidentRecord> {
    return request<IncidentRecord>(`/api/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async updateIncidentStatus(id: string, status: 'open' | 'in_progress' | 'closed'): Promise<IncidentRecord> {
    return request<IncidentRecord>(`/api/incidents/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async deleteIncident(id: string): Promise<void> {
    await request<void>(`/api/incidents/${id}`, {
      method: 'DELETE',
    });
  },

  async getActionItems(params?: URLSearchParams): Promise<ActionItem[]> {
    const suffix = params ? `?${params.toString()}` : '';
    return request<ActionItem[]>(`/api/action-items${suffix}`);
  },

  async createActionItem(payload: Partial<ActionItem> & { title: string; owner_name: string }): Promise<ActionItem> {
    return request<ActionItem>('/api/action-items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateActionItem(id: string, payload: Partial<ActionItem>): Promise<ActionItem> {
    return request<ActionItem>(`/api/action-items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteActionItem(id: string): Promise<void> {
    await request<void>(`/api/action-items/${id}`, {
      method: 'DELETE',
    });
  },

  async getBarrios(comuna_code: string): Promise<{ barrios: string[] }> {
    return request<{ barrios: string[] }>(`/api/geo/barrios?comuna_code=${encodeURIComponent(comuna_code)}`);
  },

  async getAlerts(): Promise<AlertItem[]> {
    return request<AlertItem[]>('/api/alerts');
  },

  async getSiteSummaries(): Promise<SiteSummary[]> {
    return request<SiteSummary[]>('/api/sites/summary');
  },

  async getGeofenceZones(params?: URLSearchParams): Promise<GeofenceZone[]> {
    const suffix = params ? `?${params.toString()}` : '';
    return request<GeofenceZone[]>(`/api/geofencing/zones${suffix}`);
  },

  async getGeofenceEvents(params?: URLSearchParams): Promise<GeofenceEvent[]> {
    const suffix = params ? `?${params.toString()}` : '';
    return request<GeofenceEvent[]>(`/api/geofencing/events${suffix}`);
  },

  async getGeofenceSummary(): Promise<GeofenceSiteSummary[]> {
    return request<GeofenceSiteSummary[]>('/api/geofencing/summary');
  },

  async createGeofenceEvent(payload: {
    zone_id: string;
    event_type: GeofenceEvent['event_type'];
    severity?: GeofenceEvent['severity'];
    subject_name?: string;
    subject_type?: GeofenceEvent['subject_type'];
    source?: GeofenceEvent['source'];
    notes?: string;
    occurred_at?: string;
    status?: GeofenceEvent['status'];
  }): Promise<GeofenceEvent> {
    return request<GeofenceEvent>('/api/geofencing/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateGeofenceEvent(id: string, payload: Partial<Pick<GeofenceEvent, 'status' | 'severity' | 'notes'>>): Promise<GeofenceEvent> {
    return request<GeofenceEvent>(`/api/geofencing/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async getTicketHistory(ticketType: 'incident' | 'action', ticketId: string): Promise<TicketHistoryRecord[]> {
    return request<TicketHistoryRecord[]>(`/api/tickets/history?ticket_type=${encodeURIComponent(ticketType)}&ticket_id=${encodeURIComponent(ticketId)}`);
  },

  async getEvidence(incidentId: string): Promise<EvidenceRecord[]> {
    return request<EvidenceRecord[]>(`/api/incidents/${incidentId}/evidence`);
  },

  async uploadEvidence(incidentId: string, payload: { file_name: string; mime_type?: string; content_base64: string }): Promise<EvidenceRecord> {
    return request<EvidenceRecord>(`/api/incidents/${incidentId}/evidence`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteEvidence(evidenceId: string): Promise<void> {
    await request<void>(`/api/evidence/${evidenceId}`, {
      method: 'DELETE',
    });
  },

  getEvidenceDownloadUrl(evidenceId: string): string {
    return `${API_BASE_URL}/api/evidence/${evidenceId}/download`;
  },
};
