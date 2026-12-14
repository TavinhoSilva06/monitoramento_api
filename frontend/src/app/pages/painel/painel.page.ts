import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, interval, map, Observable, of, startWith, switchMap } from 'rxjs';
import { MonitorApiService } from '../../core/monitor-api.service';
import { ApiStatus, Estado } from '../../core/models';
import {
  descreverErro,
  formatarHora,
  formatarMs,
  ORDEM_ESTADOS,
  ROTULO_ESTADO,
  tempoRelativo,
} from '../../core/format';
import { EstadoIndicadorComponent } from '../../shared/estado-indicador.component';

const INTERVALO_ATUALIZACAO_MS = 15_000;

type Leitura = { ok: true; apis: ApiStatus[] } | { ok: false; mensagem: string };

@Component({
  selector: 'app-painel',
  imports: [RouterLink, EstadoIndicadorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './painel.page.html',
  styleUrl: './painel.page.scss',
})
export class PainelPage {
  private readonly servico = inject(MonitorApiService);

  readonly apis = signal<ApiStatus[] | null>(null);
  readonly erro = signal<string | null>(null);
  readonly atualizadoEm = signal<Date | null>(null);
  readonly filtro = signal('');

  readonly rotulos = ROTULO_ESTADO;
  readonly intervaloSegundos = INTERVALO_ATUALIZACAO_MS / 1000;
  protected readonly formatarMs = formatarMs;
  protected readonly formatarHora = formatarHora;
  protected readonly tempoRelativo = tempoRelativo;

  readonly contagem = computed<Record<Estado, number>>(() => {
    const total: Record<Estado, number> = { UP: 0, DEGRADED: 0, DOWN: 0, UNKNOWN: 0 };
    for (const api of this.apis() ?? []) {
      total[api.estado] += 1;
    }
    return total;
  });

  readonly resumo = computed(() => ORDEM_ESTADOS.map((estado) => ({ estado, total: this.contagem()[estado] })));

  readonly visiveis = computed(() => {
    const termo = this.filtro().trim().toLowerCase();
    const lista = this.apis() ?? [];
    if (!termo) {
      return lista;
    }
    return lista.filter((api) => api.name.toLowerCase().includes(termo) || api.url.toLowerCase().includes(termo));
  });

  constructor() {
    interval(INTERVALO_ATUALIZACAO_MS)
      .pipe(
        startWith(0),
        switchMap(() => this.ler()),
        takeUntilDestroyed(),
      )
      .subscribe((leitura) => {
        if (leitura.ok) {
          this.apis.set(leitura.apis);
          this.erro.set(null);
          this.atualizadoEm.set(new Date());
        } else {
          this.erro.set(leitura.mensagem);
        }
      });
  }

  aoFiltrar(evento: Event): void {
    this.filtro.set((evento.target as HTMLInputElement).value);
  }

  private ler(): Observable<Leitura> {
    return this.servico.listarStatus().pipe(
      map((apis): Leitura => ({ ok: true, apis })),
      catchError((erro: unknown) => of<Leitura>({ ok: false, mensagem: descreverErro(erro) })),
    );
  }
}
