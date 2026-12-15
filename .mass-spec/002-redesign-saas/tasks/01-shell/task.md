# 01-shell: as páginas com sessão abrem dentro do shell com sidebar

## Entrega

Toda página com sessão (Início, tarefas, organizações, conta) passa a abrir dentro do shell: sidebar com o seletor de organização no topo, a navegação principal (Início, Tarefas, Organização) com o item da seção atual marcado, e o menu da conta no rodapé. O cabeçalho de hoje deixa de existir. As páginas de autenticação, `/health`, 404 e erro ficam fora do shell, num layout só com a marca. Os tokens do web passam a seguir os Fundamentos do Figma. É a base em que as outras quatro tasks encaixam.

## Cenários

- CA-01: Página com sessão abre no shell
- CA-02: O item da seção atual aparece marcado
- CA-03: Organização leva à organização ativa
- CA-07: Organização sem organização ativa
- CA-20: Páginas fora do shell

## Dependências

Nenhuma. Expõe o shell às tasks `02-seletor-de-organizacao` e `03-conta-e-inicio` (contrato) e à `04-recolher-e-celular` (merge).

## Limites da task

- Coloca o seletor de organização e o menu da conta como estão hoje, só mudando o lugar: o conteúdo deles é da `02-seletor-de-organizacao` e da `03-conta-e-inicio`.
- Move as páginas para o grupo de rotas do shell sem mudar o conteúdo delas, inclusive o Início (que a `03-conta-e-inicio` muda).
- Não implementa recolher o sidebar nem o painel do celular (`04-recolher-e-celular`), além do que o componente do shadcn já traz pronto.
- Não implementa o tema (`05-tema`).
