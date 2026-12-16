# 09-web-convites: a aba Convites, o diálogo de convidar e a acessibilidade da área

## Entrega

A aba Convites passa ao visual novo, com quem convidou, **Reenviar** e **Cancelar convite** por diálogo, o estado vazio e **Carregar mais**; o convite passa a ser feito por um diálogo, aberto pelo botão **Convidar** no topo das abas Membros e Convites. Como última task, confere a acessibilidade da área inteira e de `/organizations`.

## Cenários

- CA-19: Convidar pelo diálogo
- CA-20: O erro fica no diálogo
- CA-23: A tabela de convites e o reenvio
- CA-24: Cancelar um convite pelo diálogo
- CA-35: Acessibilidade da área da organização

## Dependências

- `07-web-membros` (merge): o lugar do botão **Convidar** na aba Membros e a pessoa em `src/components/identity/`.
- `08-web-zona-de-perigo` (merge) e `06-web-organizacoes` (merge): as páginas que o axe do CA-35 confere, já no visual novo.

## Limites da task

- `?cancelInvitation=` deixa de existir; o e2e de convites (`organization-invitations`) é reescrito para os diálogos.
- **Reenviar** chama a rota de convidar que já existe, com o email e o papel do convite; não há rota nova.
- O axe do CA-35 roda num e2e próprio da área, que abre as páginas e os diálogos das outras tasks sem mudar o código delas; uma violação numa página de outra task volta ao orquestrador.
