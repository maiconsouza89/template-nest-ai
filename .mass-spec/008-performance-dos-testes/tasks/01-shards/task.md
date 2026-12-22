# 01-shards: dividir o e2e do CI em quatro partes do web e um job da API

## Entrega

Quem abre um pull request que afeta os dois apps espera até 6 min, e não de 13 a 15, e vê no nome do job qual app e qual parte da suíte falhou.

## Cenários

- CA-01: Dividir o e2e do web em quatro partes sem perder teste
- CA-02: Rodar o e2e da API num job próprio
- CA-03: Reprovar o pull request quando uma parte falha
- CA-04: Rodar só o e2e do app afetado
- CA-05: Terminar o CI em até 6 minutos

## Dependências

Nenhuma.

## Limites da task

- Não muda nenhum teste.
- Cada job continua rodando só o app afetado. Medido no Turborepo 2.11.14: `--affected --filter=web` não roda nada quando só a API muda; `web#test:e2e --affected` roda o web mesmo assim.
- O argumento da parte (`--shard`) passado depois de `--` aparece também na task de build do web, no `--dry` do Turborepo. O plano confere se ele chega ao `next build` e, se chegar, leva a parte por outro caminho.
- A tabela de jobs e o texto sobre a camada `e2e` de `docs/reference/entrega.md` mudam junto.
