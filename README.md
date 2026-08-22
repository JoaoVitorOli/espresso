# Espresso

Um app de notas desktop no estilo Notion — editor de blocos rich-text, workspaces, busca full-text, backlinks e tags — construído com **Tauri 2 (Rust)** e **React 19**.

O princípio central: **o SQLite local é a fonte da verdade.** O app funciona 100% offline, sem conta. Login (Google, via Supabase) é opcional e serve apenas para ligar a sincronização — nunca para desbloquear o uso.

## Funcionalidades

- **Editor de blocos** sobre [Plate.js](https://platejs.org/) headless: headings, listas, to-do, toggle, blockquote, code block com título, links entre páginas e mídia (imagem, vídeo, áudio com waveform). Menu de barra `/` e toolbar flutuante na seleção.
- **Workspaces e páginas** em hierarquia de dois níveis fixos, com drag-and-drop para reordenar e mover.
- **Busca (Cmd+K)** por título e por conteúdo, via tabela virtual FTS5 do SQLite.
- **Backlinks** — painel por página, alimentado pelo parsing dos links no documento.
- **Tags** coloridas por página.
- **Personalização de página** — ícone (emoji ou imagem) e banner com reposicionamento, incluindo busca no Unsplash.
- **Sincronização opcional** com Supabase Postgres, com resolução de conflito que nunca sobrescreve silenciosamente: divergências viram uma cópia (`Página X (conflito <data>)`) para merge manual.
- **Auto-update** via `tauri-plugin-updater` e GitHub Releases, com artefatos assinados no CI.
- **Shell customizado** — barra de título própria (`decorations: false`), sidebar colapsável, dark mode e animações que respeitam `prefers-reduced-motion`.

## Stack

| Camada | Tecnologia |
|---|---|
| Shell nativo | Tauri 2 (Rust) |
| UI | React 19, TanStack Router, Tailwind 4, shadcn/ui (Radix), Motion |
| Editor | Plate.js (headless) |
| Estado | TanStack Store |
| Persistência local | SQLite via `rusqlite` (WAL), FTS5 para busca |
| Sync / Auth | Supabase (Postgres + Auth), deep link `espresso://auth/callback` |
| Anexos | Cloudflare R2 (S3-compatible, presigned upload) |
| Testes | Vitest (TypeScript) + `#[cfg(test)]` (Rust) |

## Rodando localmente

Requer [Node.js](https://nodejs.org/) (LTS), [Rust](https://rustup.rs/) e as [dependências de sistema do Tauri](https://tauri.app/start/prerequisites/) para a sua plataforma.

```bash
npm install
cp .env.example .env
npm run tauri dev
```

O `.env` é inteiramente opcional: sem ele o app abre normalmente e tudo que é local funciona. Só os recursos que dependem de serviço externo (anexos no R2, login/sync no Supabase, banners do Unsplash) ficam desligados. Veja o [`.env.example`](.env.example) para o que cada variável faz.

Para trabalhar só na UI, no navegador, sem compilar o Rust:

```bash
npm run dev
```

Note que nesse modo os comandos Tauri (`invoke`) não existem, então persistência e anexos não respondem.

Se você for usar sync, aplique o schema em [`supabase/migrations/0001_sync_tables.sql`](supabase/migrations/0001_sync_tables.sql) no seu projeto Supabase. Ele já inclui as policies de Row Level Security que restringem cada linha ao seu dono.

## Testes

```bash
npm run test
```

A cobertura é deliberadamente concentrada em **funções puras, sem efeito colateral** — as partes de maior risco: projeção de blocos (JSON do Plate → linhas indexadas), extração de links, resolução de conflito de sync e cálculo de drop no drag-and-drop. Componentes visuais não são testados: ROI baixo para um projeto solo. Os módulos Rust têm seus próprios testes inline (`cargo test` dentro de `src-tauri/`).

## Build

```bash
npm run tauri build
```

Releases são geradas pelo GitHub Actions ao publicar uma tag `v*` ([`.github/workflows/release.yml`](.github/workflows/release.yml)), que builda Windows e Linux, assina os artefatos do updater e abre a release como rascunho.

## Anexos e credenciais

O upload de anexos para o R2 hoje é **um recurso de desenvolvimento, não de distribuição.**

O motivo é arquitetural: [`src-tauri/build.rs`](src-tauri/build.rs) embute as variáveis do `.env` no binário via `cargo:rustc-env`, e o cliente assina as requisições ao R2 diretamente. Isso significa que um build feito com `R2_SECRET_KEY` preenchida carrega essa credencial em texto legível dentro do executável. Por isso o workflow de release **não** injeta as chaves do R2 — nos binários publicados o upload simplesmente não é oferecido.

O caminho correto, ainda não implementado, é o cliente pedir uma URL pré-assinada a um endpoint autenticado (uma Supabase Edge Function), sem nunca ver o secret. Até lá, não preencha `R2_SECRET_KEY` ao gerar builds que você pretende distribuir.

A `VITE_SUPABASE_ANON_KEY` é um caso diferente e não tem esse problema: a anon key é pública por design e o acesso é controlado pelas policies de RLS no Postgres.

## Estrutura

```
src/
  components/   UI por domínio (editor, shell, media, tags, page-appearance, ui)
  hooks/        hooks React reutilizáveis
  stores/       estado global (TanStack Store)
  utils/        lógica pura de domínio + testes ao lado (arquivo.ts / arquivo.test.ts)
  routes/       rotas file-based
src-tauri/src/
  commands/     comandos expostos ao frontend via invoke
  db/           acesso ao SQLite (páginas, blocos, busca, tags, workspaces)
  sync/         motor de sync, cliente HTTP, resolução de conflito, sessão
  r2.rs         upload de anexos
  unsplash.rs   busca de imagens para banner
```

A regra que organiza tudo isso: lógica pura vive separada de efeito colateral, e nada de domínio se mistura com código de UI. Mais detalhes e o raciocínio por trás das decisões em [ARCHITECTURE.md](./ARCHITECTURE.md); o design system está em [DESIGN.md](./DESIGN.md) e o histórico de implementação por fase em [ROADMAP.md](./ROADMAP.md).

## Licença

[MIT](./LICENSE) © João Vitor
