import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Checagem } from '../core/models';
import { formatarHora, formatarMs } from '../core/format';

interface PontoGrafico {
  id: number;
  x: number;
  y: number;
  ms: number;
  quando: string;
}

interface MarcaEixo {
  valor: number;
  y: number;
  rotulo: string;
}

/**
 * Latência ao longo do tempo, desenhada em SVG sem biblioteca.
 * Checagens com sucesso viram pontos ligados por linha; falhas aparecem como marcas vermelhas na base.
 */
@Component({
  selector: 'app-grafico-latencia',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (ordenadas().length === 0) {
      <p class="vazio">Nenhuma checagem neste período.</p>
    } @else {
      <svg
        class="grafico"
        [attr.viewBox]="'0 0 ' + largura + ' ' + altura"
        role="img"
        [attr.aria-label]="descricao()"
      >
        @for (marca of marcasEixo(); track marca.valor) {
          <line class="grade" [attr.x1]="margemEsq" [attr.x2]="largura - margemDir" [attr.y1]="marca.y" [attr.y2]="marca.y" />
          <text class="eixo" [attr.x]="margemEsq - 10" [attr.y]="marca.y + 4" text-anchor="end">{{ marca.rotulo }}</text>
        }

        @if (media(); as m) {
          <line class="media" [attr.x1]="margemEsq" [attr.x2]="largura - margemDir" [attr.y1]="m.y" [attr.y2]="m.y" />
        }

        @if (caminho()) {
          <path class="linha" [attr.d]="caminho()" />
        }

        <!-- Com muitas checagens, bolinhas viram ruído: só desenha quando cabem bem na tela. -->
        @if (pontos().length <= LIMITE_PONTOS) {
          @for (ponto of pontos(); track ponto.id) {
            <circle class="ponto" [attr.cx]="ponto.x" [attr.cy]="ponto.y" r="2.6">
              <title>{{ formatarHora(ponto.quando) }} · {{ formatarMs(ponto.ms) }}</title>
            </circle>
          }
        }

        @for (falha of falhas(); track falha.id) {
          <line class="falha" [attr.x1]="falha.x" [attr.x2]="falha.x" [attr.y1]="base" [attr.y2]="base - 10">
            <title>{{ formatarHora(falha.quando) }} · falha</title>
          </line>
        }

        <text class="eixo" [attr.x]="margemEsq" [attr.y]="altura - 6">{{ inicioRotulo() }}</text>
        <text class="eixo" [attr.x]="largura - margemDir" [attr.y]="altura - 6" text-anchor="end">{{ fimRotulo() }}</text>
      </svg>
    }
  `,
  styles: `
    :host { display: block; }
    .grafico { display: block; width: 100%; height: auto; overflow: visible; }
    .grade { stroke: var(--filete); stroke-width: 1; }
    .eixo { font: 400 11px var(--mono); fill: var(--tinta-3); }
    .media { stroke: var(--tinta-2); stroke-width: 1; stroke-dasharray: 3 4; }
    .linha { fill: none; stroke: var(--destaque); stroke-width: 1.6; stroke-linejoin: round; }
    .ponto { fill: var(--superficie); stroke: var(--destaque); stroke-width: 1.4; }
    .falha { stroke: var(--down); stroke-width: 2; }
    .vazio { margin: 0; padding: 48px 0; text-align: center; color: var(--tinta-3); }
  `,
})
export class GraficoLatenciaComponent {
  readonly checagens = input.required<Checagem[]>();

  readonly largura = 720;
  readonly altura = 220;
  readonly margemEsq = 58;
  readonly margemDir = 8;
  readonly margemTopo = 16;
  readonly base = this.altura - 28;

  protected readonly formatarHora = formatarHora;
  protected readonly formatarMs = formatarMs;
  protected readonly LIMITE_PONTOS = 80;

  readonly ordenadas = computed(() =>
    [...this.checagens()].sort((a, b) => a.checkedAt.localeCompare(b.checkedAt)),
  );

  private readonly janela = computed(() => {
    const tempos = this.ordenadas().map((c) => new Date(c.checkedAt).getTime());
    const inicio = tempos[0] ?? 0;
    const fim = tempos[tempos.length - 1] ?? 1;
    return { inicio, fim: fim === inicio ? inicio + 1 : fim };
  });

  readonly teto = computed(() => {
    const valores = this.ordenadas()
      .filter((c) => c.success && c.responseTimeMs != null)
      .map((c) => c.responseTimeMs as number);
    const maior = Math.max(100, ...valores);
    const potencia = Math.pow(10, Math.floor(Math.log10(maior)));
    return Math.ceil(maior / potencia) * potencia;
  });

  readonly pontos = computed<PontoGrafico[]>(() =>
    this.ordenadas()
      .filter((c) => c.success && c.responseTimeMs != null)
      .map((c) => ({
        id: c.id,
        x: this.x(c.checkedAt),
        y: this.y(c.responseTimeMs as number),
        ms: c.responseTimeMs as number,
        quando: c.checkedAt,
      })),
  );

  readonly falhas = computed(() =>
    this.ordenadas()
      .filter((c) => !c.success)
      .map((c) => ({ id: c.id, x: this.x(c.checkedAt), quando: c.checkedAt })),
  );

  readonly caminho = computed(() => {
    const pontos = this.pontos();
    if (pontos.length < 2) {
      return '';
    }
    return pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  });

  readonly media = computed(() => {
    const valores = this.ordenadas()
      .filter((c) => c.success && c.responseTimeMs != null)
      .map((c) => c.responseTimeMs as number);
    if (valores.length === 0) {
      return null;
    }
    const media = valores.reduce((soma, v) => soma + v, 0) / valores.length;
    return { y: this.y(media), rotulo: formatarMs(media) };
  });

  readonly marcasEixo = computed<MarcaEixo[]>(() => {
    const teto = this.teto();
    return [0, teto / 2, teto].map((valor) => ({ valor, y: this.y(valor), rotulo: formatarMs(valor) }));
  });

  readonly inicioRotulo = computed(() => formatarHora(new Date(this.janela().inicio)));
  readonly fimRotulo = computed(() => formatarHora(new Date(this.janela().fim)));

  readonly descricao = computed(() => {
    const total = this.ordenadas().length;
    const falhas = this.falhas().length;
    return `Latência de ${total} checagens, com ${falhas} falha${falhas === 1 ? '' : 's'}.`;
  });

  private x(iso: string): number {
    const { inicio, fim } = this.janela();
    const t = new Date(iso).getTime();
    const area = this.largura - this.margemEsq - this.margemDir;
    return this.margemEsq + ((t - inicio) / (fim - inicio)) * area;
  }

  private y(ms: number): number {
    const area = this.base - this.margemTopo;
    return this.base - (ms / this.teto()) * area;
  }
}
