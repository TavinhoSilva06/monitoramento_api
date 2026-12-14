import { HttpErrorResponse } from '@angular/common/http';
import { descreverErro, formatarMs, formatarPercentual, tempoRelativo } from './format';

describe('formatarMs', () => {
  it('mostra ausência como travessão', () => {
    expect(formatarMs(null)).toBe('—');
    expect(formatarMs(undefined)).toBe('—');
  });

  it('usa milissegundos abaixo de 1 segundo', () => {
    expect(formatarMs(184.6)).toBe('185 ms');
  });

  it('converte para segundos a partir de 1000 ms', () => {
    expect(formatarMs(2500)).toBe('2,5 s');
  });
});

describe('formatarPercentual', () => {
  it('formata com duas casas e vírgula decimal', () => {
    expect(formatarPercentual(99.5)).toBe('99,50%');
    expect(formatarPercentual(null)).toBe('—');
  });
});

describe('tempoRelativo', () => {
  const agora = Date.parse('2026-11-17T12:00:00Z');

  it('diz "nunca" quando não há checagem', () => {
    expect(tempoRelativo(null, agora)).toBe('nunca');
  });

  it('usa minutos para diferenças de poucos minutos', () => {
    expect(tempoRelativo('2026-11-17T11:55:00Z', agora)).toBe('há 5 minutos');
  });
});

describe('descreverErro', () => {
  it('explica quando o backend está fora do ar (status 0)', () => {
    const erro = new HttpErrorResponse({ status: 0 });
    expect(descreverErro(erro)).toContain('localhost:8080');
  });

  it('usa o detail do ProblemDetail quando existe', () => {
    const erro = new HttpErrorResponse({ status: 409, error: { detail: 'Já existe uma API com esse nome' } });
    expect(descreverErro(erro)).toBe('Já existe uma API com esse nome');
  });
});
