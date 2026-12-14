import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MonitorApiService, URL_BASE_API } from './monitor-api.service';

describe('MonitorApiService', () => {
  let servico: MonitorApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: URL_BASE_API, useValue: 'http://backend.test' },
      ],
    });
    servico = TestBed.inject(MonitorApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista o painel em /apis/status', () => {
    servico.listarStatus().subscribe();
    const req = http.expectOne('http://backend.test/apis/status');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('envia o período como from e to em ISO sem milissegundos', () => {
    const de = new Date('2026-11-16T12:00:00.123Z');
    const ate = new Date('2026-11-17T12:00:00.456Z');

    servico.checagens(7, { de, ate }).subscribe();

    const req = http.expectOne((r) => r.url === 'http://backend.test/apis/7/checks');
    expect(req.request.params.get('from')).toBe('2026-11-16T12:00:00Z');
    expect(req.request.params.get('to')).toBe('2026-11-17T12:00:00Z');
    req.flush([]);
  });

  it('cria uma API com o corpo no formato camelCase do backend', () => {
    servico
      .criar({ name: 'Pagamentos', url: 'https://pay.test/health', intervalSeconds: 30, expectedStatus: 200, active: true })
      .subscribe();

    const req = http.expectOne('http://backend.test/apis');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Pagamentos',
      url: 'https://pay.test/health',
      intervalSeconds: 30,
      expectedStatus: 200,
      active: true,
    });
    req.flush({});
  });
});
