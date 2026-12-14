# Frontend: painel do Monitor de APIs

Painel em Angular 22 que consome o backend do monitor (`http://localhost:8080`). Mostra as APIs monitoradas com o estado atual, o detalhe de cada uma (disponibilidade, latência média e p95, gráfico de latência e tabela de checagens) e o cadastro com edição e exclusão.

## Como rodar

Com o backend no ar (`docker compose --profile completo up -d` ou `./mvnw spring-boot:run` em `backend/`):

```bash
npm install
npm start
```

Abra `http://localhost:4200`. O painel recarrega a lista a cada 15 s e o detalhe a cada 30 s.

Se o backend estiver em outro endereço, troque `URL_BASE_API` em `src/app/core/monitor-api.service.ts`.

## Estrutura

```
src/app/
  core/       modelos, cliente HTTP (MonitorApiService) e formatação (ms, %, tempo relativo)
  shared/     indicador de estado e gráfico de latência (SVG, sem biblioteca)
  pages/
    painel/        lista de APIs e contagem por estado
    api-detalhe/   indicadores, gráfico, checagens e exclusão
    api-form/      cadastro e edição com validação
```

Componentes são standalone, usam signals e `@if`/`@for`, e a aplicação roda sem zone.js.

## Testes e build

```bash
npm test        # testes unitários (Vitest)
npm run build   # build de produção em dist/
```

## Versões

As dependências do Angular estão fixadas em 22.2.5 (versão exata), e não em faixa. Ao atualizar, revise as versões antes de fixar.
