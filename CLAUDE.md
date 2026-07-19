# CLAUDE.md

Guia de desenvolvimento para este repositório. Ver também [ARCHITECTURE.md](./ARCHITECTURE.md) para as decisões de arquitetura do produto, [DESIGN.md](./DESIGN.md) para o design system (cores, tipografia, espaçamento, guias de componente) e [ROADMAP.md](./ROADMAP.md) para o checklist de implementação por fase.

## Processo

- **Entrega incremental com revisão**: trabalho é feito em partes pequenas e independentes (uma fase/item do `ROADMAP.md` por vez). Ao concluir uma parte, parar e aguardar revisão do usuário (visual e/ou comportamental) antes de seguir pra próxima — não emendar múltiplas partes sem checkpoint.
- **TDD obrigatório para tudo que for testável**: escrever o teste primeiro, ver falhar (red), só então implementar até passar (green). Nunca escrever a implementação antes do teste em código testável (funções puras de projeção/sync/conflito, comandos Rust, etc.).

## Design

**Sempre consultar [DESIGN.md](./DESIGN.md) antes de montar ou alterar qualquer componente visual.** Ele define os tokens (cores, raio de borda, tipografia, espaçamento) e o comportamento esperado de componentes específicos (Sidebar, Buttons, Cards/Editor, Inputs, Chips/Tags). Novos componentes devem reutilizar esses tokens via Tailwind (não hardcodar cores/espaçamentos soltos) e seguir o estilo Neo-Minimalist descrito (acento neon lime único, extreme rounding, tonal elevation sem bordas).

## Regras de desenvolvimento

- **Isolamento**: tudo que for logicamente isolável (lógica de sync, projeção de blocos, parsing de links, resolução de conflito, acesso a SQLite, chamadas ao Supabase/R2) deve viver em módulos próprios, sem se misturar com código de UI. Funções puras separadas de efeitos colaterais (I/O, rede, banco).
- **Componentização**: componentes de UI devem ser separados por responsabilidade — um componente, um propósito. Evitar componentes "faz-tudo". Compor a partir de peças pequenas (padrão já natural ao usar shadcn/ui).
- **Estrutura de pastas**: organização por domínio/feature, não por tipo de arquivo genérico solto. Manter uma separação clara entre: UI (`components/`), lógica de domínio/sync (`lib/` ou `core/`), rotas (`routes/`), e código Rust (`src-tauri/src/`) espelhando a mesma separação (comandos, camada de banco, sync).
- **Testes**: tudo que for testável (principalmente lógica pura — projeção de blocos, resolução de conflito, extração de links) deve ter testes de verdade, feitos de forma profissional (casos de borda, não só o caminho feliz). Ao desenvolver, sempre rodar e garantir que os testes passem antes de considerar uma mudança concluída (`npm run test`).
