import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  catchError,
  combineLatest,
  forkJoin,
  interval,
  map,
  merge,
  Observable,
  of,
  startWith,
  Subject,
  switchMap,
} from 'rxjs';
import { MonitorApiService } from '../../core/monitor-api.service';
import { ApiMonitorada, ApiStatus, Checagem, Resumo } from '../../core/models';
import {
  descreverErro,
  formatarDataHora,
  formatarMs,
  formatarPercentual,
  tempoRelativo,
} from '../../core/format';
import { EstadoIndicadorComponent } from '../../shared/estado-indicador.component';
import { GraficoLatenciaComponent } from '../../shared/grafico-latencia.component';

const INTERVALO_ATUALIZACAO_MS = 30_000;
const LIMITE_TABELA = 100;

export const PERIODOS = [
  { horas: 24, rotulo: '24 horas' },
  { horas: 24 * 7, rotulo: '7 dias' },
  { horas: 24 * 30, rotulo: '30 dias' },
] as const;

interface Detalhe {
  api: ApiMonitorada;
  estado: ApiStatus | undefined;
  resumo: Resumo;
  checagens: Checagem[];
}

type Leitura = { ok: true; dados: Detalhe } | { ok: false; mensagem: string };

@Component({
  selector: 'app-api-detalhe',
  imports: [RouterLink, EstadoIndicadorComponent, GraficoLatenciaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-detalhe.page.html',
  styleUrl: './api-detalhe.page.scss',
})
export class ApiDetalhePage {
  private readonly servico = inject(MonitorApiService);
  private readonly router = inject(Router);

  /** Vem da rota `apis/:id` (withComponentInputBinding). */
  readonly id = input.required<string>();

  readonly periodos = PERIODOS;
  readonly horas = signal<number>(PERIODOS[0].horas);
  readonly dados = signal<Detalhe | null>(null);
  readonly erro = signal<string | null>(null);
  readonly carregando = signal(true);
  readonly confirmandoExclusao = signal(false);
  readonly excluindo = signal(false);

  private readonly recarregar = new Subject<void>();

  protected readonly formatarMs = formatarMs;
  protected readonly formatarPercentual = formatarPercentual;
  protected readonly formatarDataHora = formatarDataHora;
  protected readonly tempoRelativo = tempoRelativo;

  /** Mais recentes primeiro, limitadas para a tabela não ficar enorme. */
  readonly recentes = computed(() =>
    [...(this.dados()?.checagens ?? [])]
      .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))
      .slice(0, LIMITE_TABELA),
  );

  readonly falhasNoPeriodo = computed(() => (this.dados()?.checagens ?? []).filter((c) => !c.success).length);

  constructor() {
    combineLatest([
      toObservable(this.id),
      toObservable(this.horas),
      merge(interval(INTERVALO_ATUALIZACAO_MS), this.recarregar).pipe(startWith(null)),
    ])
      .pipe(
        switchMap(([id, horas]) => this.ler(Number(id), horas)),
        takeUntilDestroyed(),
      )
      .subscribe((leitura) => {
        this.carregando.set(false);
        if (leitura.ok) {
          this.dados.set(leitura.dados);
          this.erro.set(null);
        } else {
          this.dados.set(null);
          this.erro.set(leitura.mensagem);
        }
      });
  }

  escolherPeriodo(horas: number): void {
    this.carregando.set(true);
    this.horas.set(horas);
  }

  atualizar(): void {
    this.recarregar.next();
  }

  pedirExclusao(): void {
    this.confirmandoExclusao.set(true);
  }

  excluir(): void {
    const id = Number(this.id());
    this.excluindo.set(true);
    this.servico.remover(id).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (erro: unknown) => {
        this.excluindo.set(false);
        this.confirmandoExclusao.set(false);
        this.erro.set(descreverErro(erro));
      },
    });
  }

  private ler(id: number, horas: number): Observable<Leitura> {
    const ate = new Date();
    const periodo = { de: new Date(ate.getTime() - horas * 3_600_000), ate };

    return forkJoin({
      api: this.servico.buscar(id),
      resumo: this.servico.resumo(id, periodo),
      checagens: this.servico.checagens(id, periodo),
      lista: this.servico.listarStatus().pipe(catchError(() => of<ApiStatus[]>([]))),
    }).pipe(
      map(({ api, resumo, checagens, lista }): Leitura => ({
        ok: true,
        dados: { api, resumo, checagens, estado: lista.find((item) => item.id === id) },
      })),
      catchError((erro: unknown) => of<Leitura>({ ok: false, mensagem: descreverErro(erro) })),
    );
  }
}
