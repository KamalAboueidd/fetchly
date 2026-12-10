import { ASSISTANT_URL } from '../../config';

export interface TelemetryEvent {
  api_id: string;
  api_name: string;
  category: string;
  status_code: number;
  latency_ms: number;
  is_error: boolean;
  via_proxy: boolean;
}

export function reportApiTelemetry(event: TelemetryEvent): void {
  if (typeof window === 'undefined') return;
  try {
    fetch(`${ASSISTANT_URL}/telemetry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // non-blocking telemetry
  }
}
