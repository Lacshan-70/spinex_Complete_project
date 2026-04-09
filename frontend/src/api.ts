const API_BASE = import.meta.env.VITE_API_URL || "";

export type Role = "doctor" | "patient" | "admin";

export async function api<T>(
  path: string,
  options: RequestInit & { json?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string>),
  };
  const token = localStorage.getItem("spinex_token");
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let body: BodyInit | undefined = options.body as BodyInit | undefined;
  if (options.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.json);
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function login(email: string, password: string) {
  return api<{ access_token: string; role: Role; patient_id: string | null }>(
    "/api/v1/auth/login",
    { method: "POST", json: { email, password } }
  );
}

export type Patient = {
  id: string;
  display_name: string;
  external_ref: string | null;
  created_at: string;
};

export type Reading = {
  id: string;
  ts: string;
  zones: Record<string, number>;
  avg_pressure: number;
  max_pressure: number;
  battery_mv?: number;
};

export type MLResult = {
  posture_label: string;
  uneven_score: number;
  peak_pressure: number;
  risk_level: string;
  brace_adjustments: string[];
  class_probabilities?: Record<string, number>;
};

export type AlertRow = {
  id: string;
  severity: string;
  code: string;
  message: string;
  acknowledged: boolean;
  created_at: string;
};

export async function predictZones(zones: Record<string, number>) {
  return api<MLResult>("/api/v1/ml/predict", { method: "POST", json: { zones } });
}

export async function pushManualReading(patientId: string, zones: Record<string, number>) {
  return api<{ reading_id: string; ml: MLResult }>(
    `/api/v1/patients/${patientId}/readings/manual`,
    { method: "POST", json: { zones } }
  );
}

export async function fetchMe() {
  return api<{ id: string; email: string; role: Role; patient_id: string | null }>("/api/v1/auth/me");
}

export async function createPatient(payload: {
  display_name: string;
  external_ref?: string | null;
  notes?: string | null;
}) {
  return api<{ id: string; display_name: string }>("/api/v1/patients", {
    method: "POST",
    json: payload,
  });
}

export type DeviceRow = {
  id: string;
  serial: string;
  name: string;
  patient_id: string | null;
  last_seen_at: string | null;
};

export async function fetchDevices() {
  return api<DeviceRow[]>("/api/v1/devices");
}
