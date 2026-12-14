import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MonitorApiService } from '../../core/monitor-api.service';
import { ApiRequest } from '../../core/models';
import { descreverErro } from '../../core/format';

/** Limites espelhados do backend (`MonitoredApi` e `ApiRequest`). */
const MIN_INTERVALO = 10;
const MAX_NOME = 120;
const MAX_URL = 2048;

@Component({
  selector: 'app-api-form',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-form.page.html',
  styleUrl: './api-form.page.scss',
})
export class ApiFormPage implements OnInit {
  private readonly servico = inject(MonitorApiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  /** Presente só na edição (rota `apis/:id/editar`). */
  readonly id = input<string>();

  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erroGeral = signal<string | null>(null);
  readonly errosServidor = signal<Record<string, string>>({});

  readonly limites = { MIN_INTERVALO, MAX_NOME, MAX_URL };

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(MAX_NOME)]],
    url: ['', [Validators.required, Validators.maxLength(MAX_URL), Validators.pattern(/^https?:\/\/\S+$/i)]],
    intervalSeconds: [60, [Validators.required, Validators.min(MIN_INTERVALO), Validators.pattern(/^\d+$/)]],
    expectedStatus: [200, [Validators.required, Validators.min(100), Validators.max(599)]],
    active: [true],
  });

  get editando(): boolean {
    return this.id() !== undefined;
  }

  ngOnInit(): void {
    const id = this.id();
    if (id === undefined) {
      return;
    }
    this.carregando.set(true);
    this.servico.buscar(Number(id)).subscribe({
      next: (api) => {
        this.form.setValue({
          name: api.name,
          url: api.url,
          intervalSeconds: api.intervalSeconds,
          expectedStatus: api.expectedStatus,
          active: api.active,
        });
        this.carregando.set(false);
      },
      error: (erro: unknown) => {
        this.carregando.set(false);
        this.erroGeral.set(descreverErro(erro));
      },
    });
  }

  salvar(): void {
    this.erroGeral.set(null);
    this.errosServidor.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valor = this.form.getRawValue();
    const requisicao: ApiRequest = {
      name: valor.name.trim(),
      url: valor.url.trim(),
      intervalSeconds: Number(valor.intervalSeconds),
      expectedStatus: Number(valor.expectedStatus),
      active: valor.active,
    };

    const id = this.id();
    this.salvando.set(true);
    const operacao = id === undefined
      ? this.servico.criar(requisicao)
      : this.servico.atualizar(Number(id), requisicao);

    operacao.subscribe({
      next: (api) => this.router.navigate(['/apis', api.id]),
      error: (erro: unknown) => {
        this.salvando.set(false);
        this.tratarErro(erro);
      },
    });
  }

  /** Erros de campo (400 com `errors`) vão para o campo; os demais viram aviso geral. */
  private tratarErro(erro: unknown): void {
    if (erro instanceof HttpErrorResponse && erro.status === 400) {
      const corpo = erro.error as { errors?: Record<string, string> } | null;
      if (corpo?.errors) {
        this.errosServidor.set(corpo.errors);
        return;
      }
    }
    this.erroGeral.set(descreverErro(erro));
  }

  /** Mensagem do campo: primeiro o erro do servidor, depois a validação local. */
  mensagem(campo: keyof ApiRequest): string | null {
    const doServidor = this.errosServidor()[campo];
    if (doServidor) {
      return doServidor;
    }
    const controle = this.form.controls[campo];
    if (!controle.touched && !controle.dirty) {
      return null;
    }
    return this.mensagemLocal(campo, controle);
  }

  private mensagemLocal(campo: keyof ApiRequest, controle: AbstractControl): string | null {
    const erros = controle.errors;
    if (!erros) {
      return null;
    }
    if (erros['required']) {
      return 'Campo obrigatório.';
    }
    if (campo === 'name' && erros['maxlength']) {
      return `Use no máximo ${MAX_NOME} caracteres.`;
    }
    if (campo === 'url') {
      return erros['pattern'] ? 'Informe uma URL começando com http:// ou https://.' : 'URL muito longa.';
    }
    if (campo === 'intervalSeconds') {
      return erros['pattern'] ? 'Use apenas números inteiros.' : `O intervalo mínimo é de ${MIN_INTERVALO} segundos.`;
    }
    if (campo === 'expectedStatus') {
      return 'Use um código HTTP entre 100 e 599.';
    }
    return null;
  }
}
