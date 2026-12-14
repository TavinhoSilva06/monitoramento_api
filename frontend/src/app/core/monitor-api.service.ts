import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiMonitorada, ApiRequest, ApiStatus, Checagem, Periodo, Resumo } from './models';

/** Endereço do backend. Pode ser trocado em testes ou em outro ambiente. */
export const URL_BASE_API = new InjectionToken<string>('URL_BASE_API', {
  providedIn: 'root',
  factory: () => 'http://localhost:8080',
});

@Injectable({ providedIn: 'root' })
export class MonitorApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(URL_BASE_API);

  listarStatus(): Observable<ApiStatus[]> {
    return this.http.get<ApiStatus[]>(`${this.base}/apis/status`);
  }

  buscar(id: number): Observable<ApiMonitorada> {
    return this.http.get<ApiMonitorada>(`${this.base}/apis/${id}`);
  }

  criar(requisicao: ApiRequest): Observable<ApiMonitorada> {
    return this.http.post<ApiMonitorada>(`${this.base}/apis`, requisicao);
  }

  atualizar(id: number, requisicao: ApiRequest): Observable<ApiMonitorada> {
    return this.http.put<ApiMonitorada>(`${this.base}/apis/${id}`, requisicao);
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/apis/${id}`);
  }

  checagens(id: number, periodo?: Periodo): Observable<Checagem[]> {
    return this.http.get<Checagem[]>(`${this.base}/apis/${id}/checks`, { params: this.parametros(periodo) });
  }

  resumo(id: number, periodo?: Periodo): Observable<Resumo> {
    return this.http.get<Resumo>(`${this.base}/apis/${id}/summary`, { params: this.parametros(periodo) });
  }

  private parametros(periodo?: Periodo): HttpParams {
    let params = new HttpParams();
    if (periodo) {
      // O backend lê Instant; tirar os milissegundos evita diferenças de formato na leitura.
      params = params
        .set('from', periodo.de.toISOString().replace(/\.\d{3}Z$/, 'Z'))
        .set('to', periodo.ate.toISOString().replace(/\.\d{3}Z$/, 'Z'));
    }
    return params;
  }
}
