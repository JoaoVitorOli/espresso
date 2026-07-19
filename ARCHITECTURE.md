# Arquitetura — espresso

Notion-like desktop app, uso pessoal. Decisões tomadas em sessão de design (2026-07-19).

## Stack confirmada

- React 19 + TanStack Router + Tailwind 4 + Vite 8, empacotado com Tauri 2 (Rust).
- shadcn/ui (componentes copiados pro repo, sobre Radix) + Tailwind + Motion para animação.
- Plate.js como motor de edição rich-text (headless, controle total de UX).
- TanStack Store para estado global de UI.
- Vitest para testes.

## Persistência local

- SQLite via `rusqlite` direto (não `tauri-plugin-sql`), conexão em `tauri::State<Mutex<Connection>>`.
- `PRAGMA journal_mode=WAL` para leitura não bloquear escrita durante autosave.
- Migrations via scripts SQL versionados (ou `refinery`), sem ORM.

## Modelo de dados

- **Hierarquia de dois níveis fixos, não uma árvore recursiva**: `workspaces` (pastas, sempre raiz, sem conteúdo/editor) e `pages` (documentos, sempre filhas de exatamente um workspace via `workspace_id NOT NULL`, nunca de outra página). Uma page não pode ter filhos; um workspace não pode ter pai. São tabelas separadas (não uma única tabela `pages` self-referenciada com discriminador `kind`) porque a própria estrutura relacional já impede os estados inválidos (page com filhos, workspace aninhado) sem precisar de checagem em runtime — decisão tomada na Fase 4, quando o app ainda não tinha usuários reais, então a troca de schema não teve custo de migração de dado existente.
- Cada página só pode ser criada dentro de um workspace (não existe página avulsa na raiz) — reflete o fluxo de uso pretendido: primeiro cria-se a pasta, depois as páginas dentro dela.
- **Fonte da verdade**: documento JSON por página, no formato nativo produzido pelo Plate.js.
- A tabela `blocks` é uma **projeção/índice denormalizado**, recalculada em debounce a partir do JSON — não é a verdade de cada tecla, serve só para busca, backlinks e queries.
- Sem "databases" estruturadas (tabelas/kanban tipo Notion) — fora de escopo do MVP.
- **Tags simples** no MVP: `tags(id, name, color)` + `page_tags(page_id, tag_id)` — rótulos coloridos, sem propriedade tipada nem multi-view.

## Rotas

- `/page/$pageId` — rota única por ID de página. Workspaces não são navegáveis (são só contêineres na sidebar, sem conteúdo próprio), então não têm rota.
- Breadcrumb de uma página é sempre `[workspace, page]` — dois níveis fixos, não uma caminhada recursiva por `parent_id`.

## Busca e backlinks

- SQLite FTS5, tabela virtual `blocks_fts` sincronizada com a projeção de blocos.
- Backlinks via `links(source_block_id, target_page_id)`, extraída do parse do JSON do Plate a cada mudança.

## Anexos (imagens/vídeo/gif/pdf)

- Upload vai para **Cloudflare R2** (zero custo de egress); só a URL é salva no JSON do bloco.
- (Nota: a decisão original de anexos locais via `app_data_dir()` foi superada pela decisão de sync com R2 — mídia é sempre remota, referenciada por URL.)

## Sincronização e conta

- **SQLite local é a fonte da verdade.** Supabase Postgres é um destino de sincronização assíncrona, não substitui o local.
- **Login é opcional.** App funciona 100% offline sem conta; login com Google (via Supabase Auth) só liga a sincronização.
- Auth flow: deep link customizado (`espresso://auth/callback`) via `tauri-plugin-deep-link`, compatível nativamente com Supabase Auth.
- Gatilho de sync: ao trocar de página, ao fechar o app, manualmente, e a cada 10 min se online.
- Cada página tem `updated_at`/flag `dirty` para rastrear o que precisa sincronizar.
- **Resolução de conflito**: checagem de `updated_at` antes de sobrescrever remoto; se divergente, salva a versão local como cópia de conflito (`Página X (conflito <data>)`) para merge manual — sem CRDT, sem perda silenciosa de dado.
- Supabase free tier: ping periódico via GitHub Actions (cron) para evitar pausa por inatividade.

## Shell / UI

- Sidebar colapsável, árvore de páginas com drag-and-drop, desde o MVP.
- Command palette (Cmd+K) no MVP.
- Barra de título customizada (`decorations: false`), não a nativa do SO.
- Dark mode, paleta minimalista com um único acento de cor.

## Auto-update

- `tauri-plugin-updater` + GitHub Releases + GitHub Actions (build/assinatura automática em tag).
- Gratuito (GitHub Releases + Actions no tier padrão).
- **macOS e Windows**: suporte nativo completo (NSIS/MSI no Windows, `.app` no macOS).
- **Linux**: só funciona empacotado como **AppImage** — `.deb`/`.rpm` não suportam auto-update, exigem atualização manual.

## Testes

- Vitest focado em **funções puras sem efeito colateral** — as partes de maior risco do sistema:
  - Projeção de blocos (JSON do Plate → linhas de `blocks`).
  - Resolução de conflito de sync (comparação de `updated_at`, decisão push/pull/duplicar).
  - Extração de links/backlinks (parsing de menções no JSON).
- Sem cobertura de componentes visuais/UI — baixo ROI para projeto solo.
