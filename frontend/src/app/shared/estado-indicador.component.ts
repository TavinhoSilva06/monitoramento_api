import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Estado } from '../core/models';
import { ROTULO_ESTADO } from '../core/format';

/** Pequeno marcador de estado: uma marca colorida seguida do rótulo em texto. */
@Component({
  selector: 'app-estado-indicador',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="indicador" [attr.data-estado]="estado()">
      <span class="indicador__marca" aria-hidden="true"></span>
      <span>{{ rotulo() }}</span>
    </span>
  `,
  styles: `
    :host { display: inline-flex; }
    .indicador {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 500;
      color: var(--tinta);
      white-space: nowrap;
    }
    .indicador__marca {
      width: 9px;
      height: 9px;
      background: var(--cor-estado);
      transform: rotate(45deg);
    }
    .indicador[data-estado='UP'] { --cor-estado: var(--up); }
    .indicador[data-estado='DEGRADED'] { --cor-estado: var(--degraded); }
    .indicador[data-estado='DOWN'] { --cor-estado: var(--down); }
    .indicador[data-estado='UNKNOWN'] { --cor-estado: var(--unknown); }
  `,
})
export class EstadoIndicadorComponent {
  readonly estado = input.required<Estado>();
  readonly rotulo = computed(() => ROTULO_ESTADO[this.estado()]);
}
