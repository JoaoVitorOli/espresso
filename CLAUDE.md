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
- **Sem comentários explicativos**: código gerado não deve ter comentários explicando o que uma função/bloco faz (nada de docblocks ou comentários acima de funções). Código deve se explicar sozinho por nomes claros. Racional não-óbvio (ex: por que um token não é redeclarado) vai na documentação (ARCHITECTURE.md/DESIGN.md/este arquivo), não inline no código.

## Tokens de tema — nota para quem mexer em `src/styles.css`

O bloco de slots semânticos do shadcn (`card`, `popover`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`) não redeclara `--color-primary`, `--color-secondary` nem `--color-background`, porque esses nomes já existem na paleta Material do DESIGN.md e o usuário pediu pra mantê-la como está. O botão primário usa `bg-brand`/`text-on-brand` diretamente (não `bg-primary`) por esse motivo — não "corrigir" isso redeclarando `--color-primary` para apontar pro brand.
