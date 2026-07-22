# Roadmap — Espresso

Checklist de implementação. Ver [ARCHITECTURE.md](./ARCHITECTURE.md) para as decisões técnicas por trás de cada item e [DESIGN.md](./DESIGN.md) para os tokens/guias visuais referenciados. Regras de processo (entrega incremental + TDD) estão em [CLAUDE.md](./CLAUDE.md).

### Fase 0 — Fundações (concluído)

- [x] Scaffold Vite + React + TanStack Router + Tailwind + Tauri
- [x] Tokens de design no Tailwind (`src/styles.css`, `@theme`)
- [x] Ícone do app, nome (`productName`/título), tamanho de janela

### Fase 1 — Camada de dados local (SQLite) (concluído)

- [x] `rusqlite` no `Cargo.toml`; conexão em `tauri::State<Mutex<Connection>>`; `PRAGMA journal_mode=WAL`
- [x] Migrations: `pages`, `blocks`, `tags`, `page_tags`, `links` (schema do ARCHITECTURE.md)
- [x] Comandos Tauri: criar/ler/atualizar/apagar página, listar páginas (árvore via `parent_id`)
- [x] **TDD**: testes Rust (`#[cfg(test)]`) de cada comando escritos antes da query correspondente

Fase de infraestrutura — sem UI pra revisar aqui, só a fundação de dados.

### Fase 2 — Kit de componentes (shadcn/ui) (concluído)

- [x] `shadcn` inicializado, usando os tokens já definidos no tema Tailwind
- [x] Primitivos: Button (primary/secondary/ghost, conforme seção "Buttons" do DESIGN.md), Input, Dialog, DropdownMenu, Tooltip

Marco visual: uma tela simples com os componentes lado a lado, pra revisão de fidelidade ao DESIGN.md antes de usá-los em telas reais.

### Fase 3 — Casca do app (shell) (concluído)

- [x] Barra de título customizada (`decorations:false`, traffic-light dots)
- [x] Layout floating fluid grid: sidebar (280px) + conteúdo, margens de 24px (seção "Layout & Spacing" do DESIGN.md)
- [x] Sidebar com dados mockados (ainda sem SQLite) só pra validar o visual
- [x] Revisão de animação (padrão `review-animations`) aplicada: origem de transform em Dropdown/Tooltip, colapso da árvore com Motion, feedback de pressionar no Button, `prefers-reduced-motion` global

Marco visual: janela do app já parecendo a referência, mesmo sem dado real.

### Fase 4 — Workspaces e páginas (dados reais) (concluído)

- [x] Modelo de dois níveis: `workspaces` (pastas, raiz) e `pages` (documentos, sempre dentro de um workspace) — ver [ARCHITECTURE.md](./ARCHITECTURE.md#modelo-de-dados)
- [x] Sidebar consumindo os comandos da Fase 1 via TanStack Store
- [x] Drag-and-drop: reordenar páginas dentro de um workspace, mover entre workspaces, reordenar workspaces entre si (sem aninhamento)
- [x] Botão "Criar Workspace"; botão "+" por workspace pra criar página dentro dele; rota `/page/$pageId`; breadcrumb `[workspace, page]`
- [x] **TDD**: funções puras `buildWorkspaceTree`, `resolveDrop`/`classifyDropZone` testadas antes de implementadas

### Fase 5 — Editor (Plate.js) (concluído)

- [x] Setup Plate.js headless + blocos básicos (parágrafo, heading, lista, todo, imagem local) e blocos avançados (code block com título, mídia — imagem/áudio com waveform/vídeo)
- [x] Autosave com debounce → comando Tauri persiste o JSON da página
- [x] Anexos locais (upload via comando Tauri, arquivo salvo no app data dir)
- [x] Extra (fora do escopo original da fase): ícone de página (emoji/imagem) e banner (Openverse + reposicionamento), ver commit `feat(pages): add page icon and banner customization`
- [x] **TDD**: função pura `projectBlocks(doc) -> BlockRow[]` (projeção do JSON pra tabela `blocks`) — `src/utils/block-projection.ts`

Marco visual grande: já dá pra escrever e ver a UI do editor batendo com a referência (Plate + shadcn + Motion). Atingido.

### Fase 6 — Busca e backlinks (concluído)

- [x] **TDD**: funções puras `projectBlocks(doc) -> BlockRow[]` e `extractLinks(doc) -> Link[]` — `src/utils/block-projection.ts`
- [x] Tabela virtual FTS5 (`blocks_fts`) + sincronização com a projeção de blocos a cada autosave — `src-tauri/src/db/blocks.rs` (`sync_page_blocks`, TDD)
- [x] Command palette (Cmd+K): busca por título (SQL `LIKE`) e conteúdo (FTS5, multi-token) via comando `search_pages` — `src-tauri/src/db/search.rs` (TDD) + `src/components/shell/search-dialog.tsx`
- [x] Painel de backlinks na página — comando `list_backlinks` (TDD) + `src/components/editor/backlinks-panel.tsx`

### Fase 7 — Tags (concluído)

- [x] Schema `tags`/`page_tags` (já existia desde a Fase 1); comandos Rust de CRUD + associação a páginas (TDD, 10 testes) — `src-tauri/src/db/tags.rs`
- [x] UI de chips — `bg-primary/15` + `text-primary` (glow), decisão do usuário: cor única (lime), sem paleta por tag apesar da coluna `tags.color` existir no schema — `src/components/tags/tag-chip.tsx` + `src/components/tags/page-tags-picker.tsx` (busca/cria/aplica/remove tag na página)

### Fase 8 — Anexos (Cloudflare R2) (concluído)

- [x] Bloco de imagem/arquivo no Plate; upload via comando Tauri; URL salva no JSON do bloco — `save_attachment` agora envia pro R2 (`src-tauri/src/r2.rs`, TDD: parsing de config e geração de key) em vez de disco local; `write_attachment`/anexos locais removidos (decisão do ARCHITECTURE.md)
- [x] Credenciais via `.env` na raiz do repo (`S3_API`, `R2_ACCESS_KEY_ID`, `R2_SECRET_KEY`, `PUBLIC_DEV_URL`), carregado em runtime via `dotenvy` (`src-tauri/src/lib.rs`, resolve o caminho a partir de `CARGO_MANIFEST_DIR` pra funcionar independente do cwd)
- [x] Testado com upload real contra o bucket do usuário (arquivo de smoke test enviado e removido em seguida)

### Fase 9 — Auth + Sync (Supabase)

> ⚠️ Requer projeto Supabase + OAuth do Google configurados pelo usuário antes de começar.

- [x] Trocar `identifier` do `tauri.conf.json` (hoje é o placeholder `com.tauri.dev`) por um valor real antes desta fase
- [x] Deep link `espresso://auth/callback` via `tauri-plugin-deep-link`; login opcional nas configurações
- [x] Motor de sync: dirty flag por página, push/pull, gatilhos (troca de página, fechar app, manual, a cada 10min online) — `src-tauri/src/sync/engine.rs` + `src/hooks/use-auto-sync.ts`
- [x] **TDD**: função pura `resolveConflict(local, remote) -> Decision` — o teste de maior valor do projeto inteiro (evita perda silenciosa de dado) — `src-tauri/src/sync/conflict.rs`
- [x] Cron do GitHub Actions pra manter o projeto Supabase free tier ativo — `.github/workflows/supabase-keepalive.yml`

### Fase 10 — Auto-update

- [x] Gerar chaves de assinatura (`tauri signer generate`) — chave privada em `src-tauri/keys/` (gitignored), pública embutida em `tauri.conf.json`
- [x] `tauri-plugin-updater` configurado; workflow do GitHub Actions (build/assinatura/release em tag) — `src/hooks/use-app-updater.ts` + `.github/workflows/release.yml`
- [x] Empacotamento AppImage no Linux (necessário pro auto-update funcionar lá) — matriz do release agora builda Windows e Linux (`ubuntu-22.04`), `bundle.targets: "all"` já cobre AppImage
