# CLAUDE.md

Guia de desenvolvimento para este repositório. Ver também [ARCHITECTURE.md](./ARCHITECTURE.md) para as decisões de arquitetura do produto.

## Regras de desenvolvimento

- **Isolamento**: tudo que for logicamente isolável (lógica de sync, projeção de blocos, parsing de links, resolução de conflito, acesso a SQLite, chamadas ao Supabase/R2) deve viver em módulos próprios, sem se misturar com código de UI. Funções puras separadas de efeitos colaterais (I/O, rede, banco).
- **Componentização**: componentes de UI devem ser separados por responsabilidade — um componente, um propósito. Evitar componentes "faz-tudo". Compor a partir de peças pequenas (padrão já natural ao usar shadcn/ui).
- **Estrutura de pastas**: organização por domínio/feature, não por tipo de arquivo genérico solto. Manter uma separação clara entre: UI (`components/`), lógica de domínio/sync (`lib/` ou `core/`), rotas (`routes/`), e código Rust (`src-tauri/src/`) espelhando a mesma separação (comandos, camada de banco, sync).
- **Testes**: tudo que for testável (principalmente lógica pura — projeção de blocos, resolução de conflito, extração de links) deve ter testes de verdade, feitos de forma profissional (casos de borda, não só o caminho feliz). Ao desenvolver, sempre rodar e garantir que os testes passem antes de considerar uma mudança concluída (`npm run test`).
