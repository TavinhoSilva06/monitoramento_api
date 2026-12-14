import { HttpErrorResponse } from '@angular/common/http';
import { Estado } from './models';

export const ORDEM_ESTADOS: readonly Estado[] = ['DOWN', 'DEGRADED', 'UP', 'UNKNOWN'];

export const ROTULO_ESTADO: Record<Estado, string> = {
  UP: 'Operando',
  DEGRADED: 'Instável',
  DOWN: 'Fora do ar',
  UNKNOWN: 'Sem dados',
};

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const percentual = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const relativo = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
const dataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});
const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function formatarMs(valor: number | null | undefined): string {
  if (valor == null) {
    return '—';
  }
  if (valor < 1000) {
    return `${Math.round(valor)} ms`;
  }
  return `${numero.format(valor / 1000)} s`;
}

export function formatarPercentual(valor: number | null | undefined): string {
  return valor == null ? '—' : `${percentual.format(valor)}%`;
}

export function formatarDataHora(iso: string): string {
  return dataHora.format(new Date(iso));
}

export function formatarHora(data: Date | string): string {
  return hora.format(typeof data === 'string' ? new Date(data) : data);
}

/** "agora", "há 5 minutos", "ontem"… a partir de um instante ISO. */
export function tempoRelativo(iso: string | null | undefined, agora = Date.now()): string {
  if (!iso) {
    return 'nunca';
  }
  const segundos = Math.round((new Date(iso).getTime() - agora) / 1000);
  const absoluto = Math.abs(segundos);
  if (absoluto < 60) {
    return relativo.format(segundos, 'second');
  }
  if (absoluto < 3600) {
    return relativo.format(Math.round(segundos / 60), 'minute');
  }
  if (absoluto < 86400) {
    return relativo.format(Math.round(segundos / 3600), 'hour');
  }
  return relativo.format(Math.round(segundos / 86400), 'day');
}

/** Mensagem legível para o usuário a partir de um erro HTTP (ProblemDetail do backend). */
export function descreverErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 0) {
      return 'Não foi possível falar com o backend. Confira se ele está rodando em localhost:8080.';
    }
    const corpo = erro.error as { detail?: string } | null;
    if (corpo?.detail) {
      return corpo.detail;
    }
    return `O backend respondeu com erro ${erro.status}.`;
  }
  return 'Erro inesperado.';
}
