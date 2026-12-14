/** Estado de saúde calculado pelo backend (regra de alerta). */
export type Estado = 'UNKNOWN' | 'UP' | 'DEGRADED' | 'DOWN';

/** Uma checagem gravada pelo monitor. Os campos seguem o contrato de `ChecagemResponse`. */
export interface Checagem {
  id: number;
  statusCode: number | null;
  responseTimeMs: number | null;
  success: boolean;
  errorMessage: string | null;
  checkedAt: string;
}

/** Cadastro de uma API monitorada (`ApiResponse`). */
export interface ApiMonitorada {
  id: number;
  name: string;
  url: string;
  intervalSeconds: number;
  expectedStatus: number;
  active: boolean;
  createdAt: string;
}

/** Linha do painel: API, estado atual e última checagem (`ApiStatusResponse`). */
export interface ApiStatus {
  id: number;
  name: string;
  url: string;
  active: boolean;
  estado: Estado;
  ultimaChecagem: Checagem | null;
}

/** Corpo de criação e atualização (`ApiRequest`). */
export interface ApiRequest {
  name: string;
  url: string;
  intervalSeconds: number;
  expectedStatus: number;
  active: boolean;
}

/** Uptime, latência média e p95 do período (`ResumoResponse`). */
export interface Resumo {
  apiId: number;
  from: string;
  to: string;
  totalChecks: number;
  successfulChecks: number;
  uptimePercent: number | null;
  averageLatencyMs: number | null;
  p95LatencyMs: number | null;
}

/** Janela de consulta, já em ISO-8601. */
export interface Periodo {
  de: Date;
  ate: Date;
}
