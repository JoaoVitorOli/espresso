# AGENTS.md

Guia de desenvolvimento para este repositório. Ver também [ARCHITECTURE.md](./ARCHITECTURE.md) para as decisões de arquitetura do produto, [DESIGN.md](./DESIGN.md) para o design system (cores, tipografia, espaçamento, guias de componente) e [ROADMAP.md](./ROADMAP.md) para o checklist de implementação por fase.

## Processo

- **Entrega incremental com revisão**: trabalho é feito em partes pequenas e independentes (uma fase/item do `ROADMAP.md` por vez). Ao concluir uma parte, parar e aguardar revisão do usuário (visual e/ou comportamental) antes de seguir pra próxima — não emendar múltiplas partes sem checkpoint.
- **TDD obrigatório para tudo que for testável**: escrever o teste primeiro, ver falhar (red), só então implementar até passar (green). Nunca escrever a implementação antes do teste em código testável (funções puras de projeção/sync/conflito, comandos Rust, etc.).

## Design

**Sempre consultar [DESIGN.md](./DESIGN.md) antes de montar ou alterar qualquer componente visual.** Ele define os tokens (cores, raio de borda, tipografia, espaçamento) e o comportamento esperado de componentes específicos (Sidebar, Buttons, Cards/Editor, Inputs, Chips/Tags). Novos componentes devem reutilizar esses tokens via Tailwind (não hardcodar cores/espaçamentos soltos) e seguir o estilo Neo-Minimalist descrito (acento neon lime único, extreme rounding, tonal elevation sem bordas).

## Regras de desenvolvimento

- **Isolamento**: tudo que for logicamente isolável (lógica de sync, projeção de blocos, parsing de links, resolução de conflito, acesso a SQLite, chamadas ao Supabase/R2) deve viver em módulos próprios, sem se misturar com código de UI. Funções puras separadas de efeitos colaterais (I/O, rede, banco).
- **Componentização**: componentes de UI devem ser separados por responsabilidade — um componente, um propósito. Evitar componentes "faz-tudo". Compor a partir de peças pequenas (padrão já natural ao usar shadcn/ui).
- **Estrutura de pastas**: organização por domínio/feature, não por tipo de arquivo genérico solto. Frontend separado em `components/` (UI), `hooks/` (hooks React reutilizáveis, `use-*.ts`), `stores/` (TanStack Store, estado global), `utils/` (lógica pura de domínio — projeção de blocos, parsing de links, resolução de conflito etc. — com testes colocados ao lado, `arquivo.ts` + `arquivo.test.ts`), `lib/` (só `utils.ts`, o helper `cn()` da convenção shadcn/ui — não colocar lógica de domínio aqui), `routes/` (rotas). Rust em `src-tauri/src/` espelha a mesma separação (comandos, camada de banco, sync).
- **Testes**: tudo que for testável (principalmente lógica pura — projeção de blocos, resolução de conflito, extração de links) deve ter testes de verdade, feitos de forma profissional (casos de borda, não só o caminho feliz). Ao desenvolver, sempre rodar e garantir que os testes passem antes de considerar uma mudança concluída (`npm run test`).
- **Sem comentários explicativos**: código gerado não deve ter comentários explicando o que uma função/bloco faz (nada de docblocks ou comentários acima de funções). Código deve se explicar sozinho por nomes claros. Racional não-óbvio (ex: por que um token não é redeclarado) vai na documentação (ARCHITECTURE.md/DESIGN.md/este arquivo), não inline no código.

Escala de tipografia (`--text-*` em `src/styles.css`) é ~12% menor do que a tabela literal do DESIGN.md — o usuário achou o tamanho original grande demais depois de ver o app rodando. Manter essa escala reduzida, não os valores originais do DESIGN.md, como fonte da verdade pra tamanho de fonte.

## Tokens de tema — nota para quem mexer em `src/styles.css`

`--color-primary`/`--color-primary-foreground` são o acento neon lime (`#ccff00`/`#0a0a0a`) — decisão explícita do usuário, tem prioridade sobre o valor branco que a paleta Material do DESIGN.md geraria pra "primary". Todo componente que representa a cor de marca/ação principal usa `bg-primary`/`text-primary`/`ring-primary` (não existe mais um token `brand` separado — foi consolidado em `primary` pra não ter dois nomes pro mesmo valor). O bloco de slots semânticos do shadcn não redeclara `--color-secondary` nem `--color-background`, porque esses nomes já existem na paleta Material do DESIGN.md e o usuário pediu pra mantê-la como está.
