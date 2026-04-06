CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS snapshots (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp timestamptz NOT NULL DEFAULT now(),
  ups_autonomy numeric NOT NULL,
  network_latency numeric NOT NULL,
  temperature numeric NOT NULL,
  security_incidents integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_date date NOT NULL,
  shift text NOT NULL,
  narrative text NOT NULL,
  reporter_name text NOT NULL,
  ups_autonomy_avg numeric,
  network_latency_avg numeric,
  temperature_avg numeric,
  security_incidents_total integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_snapshots_timestamp ON snapshots(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_reports_report_date ON reports(report_date DESC);

INSERT INTO snapshots (timestamp, ups_autonomy, network_latency, temperature, security_incidents)
VALUES
  (now() - interval '10 minutes', 45.2, 12.4, 22.1, 0),
  (now() - interval '20 minutes', 44.8, 13.1, 22.3, 0),
  (now() - interval '30 minutes', 45.5, 11.8, 22.0, 0),
  (now() - interval '40 minutes', 45.0, 12.9, 22.2, 0),
  (now() - interval '50 minutes', 44.7, 13.5, 22.4, 0),
  (now() - interval '60 minutes', 45.3, 12.2, 21.9, 0)
ON CONFLICT DO NOTHING;

INSERT INTO reports (report_date, shift, narrative, reporter_name, ups_autonomy_avg, network_latency_avg, temperature_avg, security_incidents_total)
VALUES
  (CURRENT_DATE - 1, 'Turno Mañana', 'Operación normal. Todos los sistemas funcionando correctamente. Se realizó inspección de rutina del UPS. Temperatura del data center dentro de rangos normales.', 'Juan Pérez', 45.1, 12.5, 22.2, 0)
ON CONFLICT DO NOTHING;
