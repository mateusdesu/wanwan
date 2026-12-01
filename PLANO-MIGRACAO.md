# Plano de migração: front estático + API Hono no Cloudflare, depois Capacitor

Este plano é para ser seguido por um agente (Claude Code) em passos pequenos. Cada passo termina com um critério de pronto verificável. Faça um commit por passo e não avance com um critério vermelho.

## Objetivo

| Hoje | Depois |
|---|---|
| Um app Next 16 com Server Components, server actions, rotas de API e `proxy.ts` | `apps/web`: Next com `output: "export"` (só HTML/JS estático) no Cloudflare Pages |
| Lógica em `src/server/services`, chamada direto pelas páginas | `apps/api`: Hono no Cloudflare Workers, expondo os services como JSON |
| | `packages/core`: schema, services, `lib/`, LLM, e-mail e auth, compartilhados |
| | Fase 3: o mesmo `apps/web` empacotado com Capacitor (iOS e Android) |

O banco continua no Neon (Postgres). A busca de alimentos depende de `pg_trgm` e `unaccent`, então não trocar por D1.

## Regras para o agente

1. Leia `CLAUDE.md` antes de começar. As invariantes de segurança continuam valendo: o `userId` vem sempre da sessão no servidor (agora o middleware do Hono), nunca do corpo ou da query; todo service continua filtrando por `userId`.
2. Não mexa nas configurações de privacidade da IA (`provider.zdr`, `data_collection: "deny"`, reasoning desligado), na cota diária (`AI_DAILY_LIMIT`), no guarda anti-alucinação do chat nem no esquema de refs curtas (`F1`, `P3`, `L2`).
3. Não altere o schema do banco neste plano. Nenhuma migração de dados é necessária.
4. O app web atual tem que continuar funcionando até o passo 2.9. As telas migram uma por vez.
5. Verificação padrão de cada passo, além do critério específico: `bun run lint`, type check (`bunx tsc --noEmit` em cada pacote) e build sem erro.
6. Nunca commitar `.env`, `.dev.vars` ou segredos. Use `wrangler secret put` em produção.
7. O Next 16 tem mudanças em relação ao que você conhece. Consulte `node_modules/next/dist/docs/` (export estático, `useSearchParams`, Suspense) antes de escrever código do Next.

---

## Fase 0: preparação

**0.1 Linha de base.** Instale as dependências, rode lint, type check e build do app atual e anote o resultado. Crie a branch `migracao-cloudflare`.
Pronto quando: os três passam (ou os erros que já existiam estão anotados no PR).

**0.2 Roteiro de teste manual.** Escreva `docs/roteiro-teste.md` com o fluxo que será repetido ao fim de cada fase: cadastrar, entrar, sair, esqueci a senha, marcar item feito/pulado/desfazer, substituir, adicionar extra, água, remover registro, criar plano, refeição e item, importar planilha (CSV e XLSX), ativar e excluir plano, dashboards dia/semana/mês com navegação de data, salvar peso, perfil, consentimento, exportar dados, excluir conta e o chat registrando um alimento.
Pronto quando: o arquivo existe e o fluxo passa no app atual.

## Fase 1: monorepo e núcleo compartilhado

**1.1 Workspaces.** Converta o repositório para workspaces do Bun: `apps/web` (o Next atual, movido com `git mv`), `apps/api` (vazio por enquanto) e `packages/core`. Ajuste `tsconfig`, os aliases `@/` e os scripts na raiz (`dev:web`, `dev:api`, `db:*`).
Pronto quando: `bun run dev:web` sobe e o app funciona igual.

**1.2 Mover a lógica para `packages/core`.** Mova `src/server/db`, `src/server/services`, `src/server/llm.ts`, `src/server/email.ts` e `src/lib` para `packages/core/src`, exportando como `@wanwan/core/...`. Os scripts `seed-foods.ts` e `setup-db.ts`, o `drizzle.config.ts` e `data/taco.csv` vão para `packages/core` também. Remova `import "server-only"` dos arquivos do core (ele é só do Next) e deixe essa proteção nos arquivos que ficarem no `apps/web`.
Pronto quando: `apps/web` importa tudo de `@wanwan/core`, o build passa e o roteiro de teste passa.

**1.3 Auth sem dependência do Next.** Em `packages/core/src/auth.ts`, exporte `createAuth(opts)` que monta o `betterAuth` sem o plugin `nextCookies`, recebendo `baseURL`, `trustedOrigins` e `plugins` extras. O `apps/web` continua usando `createAuth({ plugins: [nextCookies()] })` enquanto ainda tiver server actions.
Pronto quando: login, cadastro e reset de senha funcionam como antes.

**1.4 Testes mínimos do core.** Adicione `bun test` com testes de `lib/dates`, `lib/nutrition`, `lib/stats` e do parser `plan-import/spreadsheet.ts` (CSV com vírgula decimal, cabeçalhos PT e EN, herança de refeição). Esses testes protegem as próximas mudanças.
Pronto quando: `bun test` passa em `packages/core`.

## Fase 2: API Hono no Workers e front estático

### API

**2.1 Esqueleto do Worker.** Em `apps/api`, crie o app Hono com `wrangler.toml` (`compatibility_flags = ["nodejs_compat"]` e uma `compatibility_date` recente). Confirme na documentação do Cloudflare que, com essa data, `process.env` é preenchido a partir de vars e secrets. Se for, o core continua lendo `process.env` sem mudança. Se não for, crie em `packages/core` um `getEnv()` alimentado por um middleware a cada request. Variáveis locais ficam em `apps/api/.dev.vars` (no `.gitignore`). Crie `GET /api/health`.
Pronto quando: `wrangler dev` responde `GET /api/health` com `{ ok: true }` e uma consulta simples ao Neon funciona.

**2.2 Auth, CORS e sessão.** Monte o Better Auth em `app.on(["GET","POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))`. Adicione o middleware de CORS do Hono com `credentials: true` e uma lista explícita de origens (`WEB_ORIGINS`, separada por vírgula). Crie o middleware `requireUser` que chama `auth.api.getSession({ headers: c.req.raw.headers })`, responde 401 sem sessão e coloca `user` no contexto. Configure `trustedOrigins` com as mesmas origens.
Pronto quando: com `curl`, cadastrar e entrar devolvem o cookie de sessão e uma rota protegida devolve 401 sem ele e 200 com ele.

**2.3 Endpoints.** Cada endpoint valida a entrada com zod (reaproveite `dateSchema` e `uuid` de `actions/shared.ts`, movidos para o core) e chama o service existente com `c.get("user").id`. O mapa:

| Origem hoje | Endpoint |
|---|---|
| `today/page.tsx` (plano ativo, registros, água, perfil) | `GET /api/day?date=` |
| `dashboard/day` | `GET /api/day?date=` (o mesmo) |
| `dashboard/week`, `dashboard/month` (`loadRange`, `loadWeights`) | `GET /api/stats?start=&end=` |
| `markDone` / `markSkipped` / `undoItem` | `POST /api/logs/plan-item/:itemId/{done,skipped,undo}` com `{ date }` |
| `substituteItem` | `POST /api/logs/plan-item/:itemId/substitute` |
| `addExtraItem` | `POST /api/logs/extra` |
| `removeLog` | `DELETE /api/logs/:logId` |
| `drinkWater` | `POST /api/water` com `{ date, ml }` |
| `plan/page.tsx` (`listPlans`, `getPlan`) | `GET /api/plans`, `GET /api/plans/:id` |
| `createPlanAction` | `POST /api/plans` |
| `importPlanAction` | `POST /api/plans/import` (ver 2.4) |
| `addMealAction` / `deleteMealAction` | `POST /api/plans/:id/meals`, `DELETE /api/meals/:id` |
| `addItemAction` / `deleteItemAction` | `POST /api/meals/:id/items`, `DELETE /api/items/:id` |
| `activatePlanAction` / `deletePlanAction` | `POST /api/plans/:id/activate`, `DELETE /api/plans/:id` |
| `profile/page.tsx` + `saveProfile` | `GET /api/profile`, `PUT /api/profile` |
| `saveWeight` | `POST /api/weights` |
| `acceptConsent` | `POST /api/consent` |
| `deleteAccount` | `DELETE /api/account` |
| rota `api/account/export` | `GET /api/account/export` |
| rota `api/foods/search` | `GET /api/foods/search?q=` |
| rota `api/chat` | `POST /api/chat` (mantém os mesmos status 400/401/429/502/503) |
| `chat/page.tsx` (`llmConfigured`) | `GET /api/config` com `{ ai: boolean }` |

`resolveFoodInput` (em `actions/shared.ts`) lê `FormData`. Troque por uma versão que recebe um objeto JSON validado por zod e mova para o core.
Pronto quando: cada endpoint tem um teste com `app.request()` do Hono (com o banco de desenvolvimento ou um mock dos services) cobrindo 401 sem sessão, 400 com entrada inválida e o caso feliz, e um teste confirma que um usuário não lê nem altera dado de outro.

**2.4 Importação de planilha.** O `exceljs` é o ponto de risco no Workers. Faça um teste rápido: importe um XLSX real pelo endpoint no `wrangler dev` e meça o tamanho do bundle (`wrangler deploy --dry-run --outdir`).
- Se funcionar e o bundle couber no limite do plano: mantenha no servidor, recebendo o arquivo por `multipart/form-data` (limite de 5 MB mantido).
- Se não: leia a planilha no navegador (import dinâmico do `exceljs`, ou SheetJS) e envie as `Sheet[]` em JSON. Refatore `importPlanSmart` para aceitar `Sheet[]` além do `ArrayBuffer`, sem mudar as regras.
Pronto quando: CSV e XLSX de exemplo importam com o mesmo resultado do app atual, inclusive o caminho pela IA.

**2.5 Chat e IA no Worker.** Confirme que `runChat` roda no Worker com o provider do AI SDK, que a cota e o `ai_usage` são gravados e que o timeout de 60 s do `callModel` continua valendo.
Pronto quando: uma conversa que registra um alimento funciona via `wrangler dev` e aparece em `ai_usage`.

### Front

**2.6 Cliente de API e sessão no front.** Em `apps/web`, crie `lib/api.ts` com `apiFetch` (base em `NEXT_PUBLIC_API_URL`, `credentials: "include"`, erro tipado e redirecionamento para `/login` em 401). Aponte o `authClient` do Better Auth para a mesma base. Adicione TanStack Query com um `QueryClientProvider`. Crie o componente `RequireAuth` (usa `authClient.useSession`, mostra um carregamento e redireciona para `/login` sem sessão) para substituir `requireUser()` no layout `(app)`, e o inverso para o layout `(auth)`.
Pronto quando: o login funciona contra a API Hono rodando localmente.

**2.7 Migrar as telas, uma por commit.** Ordem sugerida, da mais simples para a mais acoplada: perfil, plano (e importação), dashboard dia, semana e mês, hoje, chat. Para cada tela:
- Vira componente cliente que busca com `useQuery` em `apiFetch`.
- Cada server action vira `useMutation` que chama o endpoint e, no sucesso, faz `invalidateQueries` no lugar de `revalidatePath`. Os `redirect()` viram `router.push`.
- `?date=` passa a ser lido com `useSearchParams` dentro de `<Suspense>`. A data de hoje é calculada no cliente com `todayIn(user.timezone ?? "America/Sao_Paulo")`.
- Ações frequentes (marcar item, água) podem usar atualização otimista, mas só depois de funcionar sem ela.
- A tela não pode mais importar nada de `@wanwan/core` que toque o banco. Só `lib/` puro é permitido.
Pronto quando: a parte do roteiro de teste daquela tela passa com a API Hono, e o app antigo continua funcionando nas telas ainda não migradas.

**2.8 Auth pages e e-mail.** Login, cadastro, esqueci e redefinir senha já são client components: só confirme que usam o novo `authClient`. O `redirectTo` do reset de senha passa a ser a URL absoluta do front (`WEB_URL/reset-password`).
Pronto quando: o e-mail de reset (ou o log no console, sem `RESEND_API_KEY`) leva à página certa e a troca de senha funciona.

**2.9 Ligar o export estático.** Com todas as telas migradas: apague `src/app/actions`, `src/app/api`, `src/server` e `src/proxy.ts` do `apps/web`, remova `nextCookies` e as dependências de servidor do `package.json` do web, e defina `output: "export"` no `next.config.ts` (com `images.unoptimized` se houver `next/image`). Confirme que `manifest.ts` e `sw.js` continuam saindo no build.
Pronto quando: `bun run build` gera a pasta `out/`, nenhum arquivo do `apps/web` importa código de servidor, e o roteiro de teste completo passa servindo `out/` com um servidor estático contra a API local.

### Deploy

**2.10 Publicar.**
- API: `wrangler deploy`, com os segredos via `wrangler secret put` (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `OPENROUTER_API_KEY`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID/SECRET` se usar) e as vars (`BETTER_AUTH_URL`, `WEB_ORIGINS`, `WEB_URL`, `EMAIL_FROM`, `LLM_*`, `AI_DAILY_LIMIT`).
- Front: projeto no Cloudflare Pages com build `bun run build` em `apps/web` e saída `out`.
- Domínio: prefira servir a API no mesmo domínio do front com uma rota do Worker em `seudominio/api/*`. Assim o cookie é do próprio site e o CORS só importa para o app nativo. Se usar subdomínios separados, configure os cookies entre subdomínios do Better Auth.
- Atualize o CI (lint, type check, testes e build dos três pacotes) e o `README.md`/`CLAUDE.md` com a nova arquitetura e comandos.
Pronto quando: o roteiro de teste completo passa em produção.

## Fase 3: Capacitor

**3.1 Instalar.** Em `apps/web`, adicione `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios` e `@capacitor/android`, com `webDir: "out"` e `appId` definido com o Mateus. Rode `cap add ios` e `cap add android`.
Pronto quando: `bun run build && bunx cap sync` passa e o app abre no simulador Android (e no iOS, se houver um Mac).

**3.2 Auth por token no app nativo.** No WebView, cookie para outro domínio é frágil, principalmente no iOS. Ative o plugin `bearer` do Better Auth na API. No front, quando `Capacitor.isNativePlatform()`, guarde o token num armazenamento seguro (plugin de secure storage) e envie `Authorization: Bearer` no `apiFetch` e no `authClient`. Na web, continue com cookie. Adicione as origens do Capacitor (`capacitor://localhost` no iOS, `https://localhost` no Android) em `WEB_ORIGINS` e `trustedOrigins`.
Pronto quando: no simulador dá para cadastrar, entrar, fechar e reabrir o app continuando logado, e sair.

**3.3 Ajustes de app nativo.** Não registrar o service worker no nativo. `NEXT_PUBLIC_API_URL` absoluto no build nativo. Barra de status e safe areas (o layout já usa `env(safe-area-inset-*)`). Ícones e splash com `@capacitor/assets` a partir do logo da tigela. Botão voltar do Android.
Pronto quando: o roteiro de teste completo passa no simulador Android.

**3.4 Links de volta para o app.** O reset de senha (e o login com Google, se for mantido) precisam voltar ao app. Configure um deep link ou universal/app links. O Google bloqueia login dentro de WebView, então o login com Google deve abrir no navegador do sistema e voltar pelo deep link. Se for complicar, deixe o Google só na web na primeira versão.
Pronto quando: o link do e-mail de reset abre a tela certa (no app ou na web) e funciona.

**3.5 Lojas.** Contas de desenvolvedor (Apple e Google), política de privacidade (dados de saúde e uso de IA, que já são temas da LGPD no app), builds de release assinados e teste interno (TestFlight e teste interno do Google Play).
Pronto quando: as duas builds estão em teste interno.

---

## Estimativa

Chute baseado no tamanho do código, não medido: Fase 1 em 1 a 2 dias, a API em 2 a 4 dias, as telas em 1 a 2 semanas e o Capacitor em 2 a 4 dias até o simulador (as lojas dependem das revisões da Apple e do Google).
