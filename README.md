# Wanwan 🥗

PWA de acompanhamento de plano alimentar: monte ou importe seu plano, registre o que come (por toque ou conversando com a IA) e acompanhe calorias, macros, água, peso e aderência.

> **Status:** projeto pessoal, em desenvolvimento e sem fins comerciais. Ainda não está hospedado/publicado; este repositório é público apenas como código. Não há coleta de dados de usuários em produção. Se você hospedar o app, você será o controlador dos dados.

[![CI](https://github.com/mateusdesu/wanwan/actions/workflows/ci.yml/badge.svg)](https://github.com/mateusdesu/wanwan/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-Neon-4169E1?logo=postgresql&logoColor=white)

<p align="center">
  <img src="docs/screenshots/hoje.png" width="270" alt="Tela Hoje: calorias, macros e refeições do dia">
  <img src="docs/screenshots/semana.png" width="270" alt="Dashboard semanal com calorias por dia e aderência">
  <img src="docs/screenshots/chat.png" width="270" alt="Chat com IA registrando uma fatia de pizza no jantar">
</p>

<p align="center">
  <img src="docs/screenshots/plano.png" width="270" alt="Plano alimentar com refeições e itens">
  <img src="docs/screenshots/mes.png" width="270" alt="Dashboard mensal com sequência e calendário de aderência">
</p>

<p align="center"><sub>Capturas do app rodando com uma conta e dados fictícios.</sub></p>

## Destaques técnicos

- **IA que age, com limites.** O chat é um agente com *tool calling*: registra alimentos, marca e substitui itens do plano, anota água e consulta o histórico. O modelo só enxerga referências curtas (`F1`, `P3`, `L2`), que o servidor converte em ids reais dentro daquela requisição.
- **Trava anti-alucinação.** Se o modelo afirma ou promete uma alteração sem ter chamado a ferramenta, o servidor reforça o pedido uma vez. Se ainda assim nada for executado, avisa que **nada foi alterado**. As confirmações na interface vêm do resultado real das ferramentas, não do texto do modelo.
- **Determinístico antes da IA.** A importação de planilha tenta primeiro um parser por colunas (PT/EN, vírgula decimal, células mescladas). A IA só entra quando ele falha, e os valores seguem a prioridade **planilha → TACO → estimativa**.
- **Privacidade.** Chamadas à OpenRouter exigem *Zero Data Retention* (`provider.zdr`) e `data_collection: "deny"`. O histórico do chat fica só no `sessionStorage`. O cadastro exige o aceite de uma **versão** do texto de consentimento (quem aceitou uma versão antiga vê a tela de novo). Há exportação e exclusão de conta (LGPD). A página `/privacidade` ainda é um **rascunho** com revisão jurídica pendente.
- **Custo sob controle.** Cota diária por usuário e registro de tokens e custo de cada uso.
- **Números sob o controle da pessoa.** Calorias e gramas podem ser escondidas no Perfil. A preferência vale nas telas renderizadas no servidor **e** no chat: o modelo recebe os dados sem os números que a pessoa escolheu não ver, então não tem como repeti-los.
- **Um companheiro, não um cobrador.** O chat tem persona própria (o Wanwan) e regras explícitas de tom: nada de "acima da meta", culpa, elogio a comer pouco ou promessa de emagrecimento. Quando o provedor recusa um pedido de compensação, o app devolve uma resposta de acolhimento aprovada pela nutrição, em português. As heurísticas de intenção (pedido × pergunta, porção repetida, escolha de opção) vivem em `src/lib/chat-intent.ts`, com testes no CI.
- **Busca tolerante a erros.** `pg_trgm` + `unaccent` sobre a tabela TACO e os alimentos do próprio usuário.

## Funcionalidades

| Área | O que faz |
|---|---|
| **Hoje** | Marcar "comi", "pular" ou "substituir" por item, ou a **refeição inteira** em um toque, com desfazer; itens extras e água |
| **Plano** | Criação manual ou importação de planilha XLSX/CSV, com **opções por refeição** (Opção 1, 2, 3…, quantas quiser) para planos que oferecem alternativas |
| **Chat** | Registro em linguagem natural e perguntas sobre o plano, as metas e o histórico |
| **Dashboard** | Visões de dia, semana e mês: aderência, médias, sequências, melhor e pior dia, peso |
| **Perfil** | Metas de calorias, macros e água; macros calculados a partir das calorias quando não informados; **esconder calorias e gramas** no app todo |
| **Conta** | E-mail e senha, redefinição de senha, consentimento LGPD, exportação e exclusão |
| **PWA** | Instalável no celular, com cache apenas de arquivos estáticos |

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Actions, Turbopack, React 19) |
| Runtime / package manager | [Bun](https://bun.sh) (`bun@1.4.2`) |
| Banco | [Neon](https://neon.tech) (Postgres) via `@neondatabase/serverless` |
| ORM | [Drizzle ORM](https://orm.drizzle.team) + `drizzle-kit` |
| Auth | [Better Auth](https://www.better-auth.com) |
| IA | [OpenRouter](https://openrouter.ai) (GPT-6 Luna, com fallback para Claude Haiku 4.5) + [Vercel AI SDK](https://ai-sdk.dev) no chat |
| Estilo | Tailwind CSS v4 |
| CI | GitHub Actions: lint, checagem de tipos, **testes** e build |

## Arquitetura

Cada camada tem uma responsabilidade:

```
src/
├── app/
│   ├── (auth)/          # login, cadastro, redefinição de senha
│   ├── (app)/           # área logada: today, plan, dashboard, profile, chat
│   ├── actions/         # server actions: autenticam, validam (zod) e chamam um service
│   └── api/             # auth, busca de alimentos, exportação de dados, chat
├── server/
│   ├── services/        # regras de negócio e acesso ao banco, sempre filtrados por userId
│   ├── db/              # client e schema Drizzle
│   ├── auth/            # Better Auth
│   └── llm.ts           # OpenRouter, cota e custo
├── lib/                 # lógica pura: datas, nutrição, estatísticas
├── components/
└── proxy.ts             # checagem otimista de sessão nas rotas
scripts/                 # preparo do banco e carga de alimentos
data/taco.csv            # base de alimentos
```

Decisões que valem em todo o código:

- O `userId` **sempre** vem da sessão no servidor, nunca do cliente.
- O `proxy.ts` só verifica se há cookie; a sessão é validada de fato nos layouts e em `requireUser()`.
- Datas são strings `"YYYY-MM-DD"` no fuso do usuário, com aritmética em UTC.

## Como rodar

Pré-requisitos: [Bun](https://bun.sh) 1.4.2 e uma conta no [Neon](https://neon.tech).

```bash
git clone https://github.com/mateusdesu/wanwan.git
cd wanwan
bun install
cp .env.example .env     # BETTER_AUTH_SECRET e demais chaves
# URLs do banco de desenvolvimento (ficam fora do Git):
cp .env.example .env.development.local   # deixe nele só DATABASE_URL e DATABASE_URL_UNPOOLED
```

Prepare o banco e suba o servidor:

```bash
bun run db:push          # aplica o schema
bun run db:setup         # extensões pg_trgm/unaccent e índice fuzzy
bun run db:seed          # base de alimentos
bun run dev              # http://localhost:3000
```

**Dev x produção:** `bun run dev` e os scripts `db:*` leem primeiro o `.env.development.local` (banco de testes `wanwan-teste`, no Neon) e depois o `.env`; por isso o desenvolvimento nunca toca a produção, sem trocar arquivo. A produção usa as variáveis do próprio servidor. Quando o esquema mudar, rode `bun run db:push` no banco de testes. Fluxo de trabalho (GitHub Flow): cada tarefa tem a sua branch `tarefa/<nome-curto>` saindo da `main`; o merge na `main` é só por pull request com o CI verde, em squash (1 commit por tarefa), e a `main` fica sempre no ar.

Outros comandos: `bun run build`, `bun run lint` e `bun run db:studio`.

### Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | ✅ | Neon com connection pooling (host `-pooler`) |
| `DATABASE_URL_UNPOOLED` | ✅ | Neon sem pooling (usado por drizzle-kit e setup) |
| `BETTER_AUTH_SECRET` | ✅ | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | ✅ | URL pública do app (dev: `http://localhost:3000`) |
| `OPENROUTER_API_KEY` | — | Habilita a IA (chat e importação inteligente) |
| `LLM_TEXT_MODEL` | — | Modelo principal (padrão `openai/gpt-6-luna`) |
| `LLM_FALLBACK_MODEL` | — | Fallback automático (padrão `anthropic/claude-haiku-4.5`) |
| `AI_DAILY_LIMIT` | — | Máximo de chamadas de IA por usuário por dia (padrão 150) |
| `RESEND_API_KEY` | — | E-mail de redefinição de senha. Sem ela, o link só aparece no console |
| `EMAIL_FROM` | — | Remetente dos e-mails |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | Habilitam o provedor Google no backend (a interface ainda não tem o botão) |
| `DEV_HOSTS` | — | Só em dev: hosts extras para abrir o app fora do `localhost` |
| `LLM_VISION_MODEL` / `FEATURE_PHOTO_AI` | — | Reservadas para a futura análise de fotos |

> Antes de trocar de modelo, confirme que há um endpoint com Zero Data Retention em `openrouter.ai/api/v1/endpoints/zdr`.

> Esta versão do Next.js tem *breaking changes*. Antes de mexer no código, consulte `node_modules/next/dist/docs/`.

## Próximos passos

- 📷 Registro de refeição por foto
- 📄 Importação de plano em PDF ou imagem
- 🔔 Lembretes por push
- 🔑 Botão de login com Google
- 📧 Verificação de e-mail

## Documentação

- [`IDEIAS.md`](IDEIAS.md) — ideias e backlog de produto, com o que já foi feito e o que falta.
- [`PLANO-MIGRACAO.md`](PLANO-MIGRACAO.md) — plano futuro de migração para Cloudflare + Capacitor; **não iniciado**.
- [`CLAUDE.md`](CLAUDE.md) — guia de arquitetura e invariantes para quem (pessoa ou agente) mexe no código.
- [`docs/consentimento/`](docs/consentimento/) — texto de cada versão do consentimento aceito.

## Fonte dos dados (TACO)

Os dados de `data/taco.csv` vêm de:

> NÚCLEO DE ESTUDOS E PESQUISAS EM ALIMENTAÇÃO (NEPA/UNICAMP). **Tabela Brasileira de Composição de Alimentos – TACO**. 4ª ed. revisada e ampliada. Campinas: NEPA/UNICAMP, 2011.

A publicação declara: *"É permitida a reprodução parcial ou total desta obra, desde que citada a fonte."* Mantenha esta citação ao redistribuir os dados. Este projeto não é afiliado ao NEPA/UNICAMP.

O CSV é um recorte por 100 g, com energia e macronutrientes, de 591 dos 597 alimentos. Ficaram de fora 6 sem esses valores (dois sais, coco verde cru, iogurte sabor abacaxi e os leites de vaca integral e desnatado UHT). Valores marcados como `Tr` (traços) ou `NA` (não aplicável) aparecem como 0.
