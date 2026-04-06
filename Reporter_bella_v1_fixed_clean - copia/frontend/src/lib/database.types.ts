export interface Database {
  public: {
    Tables: {
      snapshots: {
        Row: {
          id: string;
          timestamp: string;
          ups_autonomy: number;
          network_latency: number;
          temperature: number;
          security_incidents: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          timestamp?: string;
          ups_autonomy: number;
          network_latency: number;
          temperature: number;
          security_incidents?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          timestamp?: string;
          ups_autonomy?: number;
          network_latency?: number;
          temperature?: number;
          security_incidents?: number;
          created_at?: string;
        };
      };
      reports: {
        Row: {
          id: string;
          report_date: string;
          shift: string;
          narrative: string;
          reporter_name: string;
          ups_autonomy_avg: number | null;
          network_latency_avg: number | null;
          temperature_avg: number | null;
          security_incidents_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_date: string;
          shift: string;
          narrative: string;
          reporter_name: string;
          ups_autonomy_avg?: number | null;
          network_latency_avg?: number | null;
          temperature_avg?: number | null;
          security_incidents_total?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          report_date?: string;
          shift?: string;
          narrative?: string;
          reporter_name?: string;
          ups_autonomy_avg?: number | null;
          network_latency_avg?: number | null;
          temperature_avg?: number | null;
          security_incidents_total?: number;
          created_at?: string;
        };
      };
    };
  };
}

export type Snapshot = Database['public']['Tables']['snapshots']['Row'];
export type Report = Database['public']['Tables']['reports']['Row'];
