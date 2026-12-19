# 07-organizacao-e-conta: as áreas da organização e da conta com abas sublinhadas, cards, zona de perigo e alvos de 44px

## Entrega

As áreas da organização e da conta no layout novo: abas sublinhadas, o selo "Você" na tabela de membros, as abas Perfil, Segurança e Geral em cards com rodapé, a foto e o logo trocados por um botão sobre o avatar do cabeçalho, sem os cards Foto e Logo, a Zona de perigo da organização e a da conta numa caixa só com borda destrutiva, e os controles do celular com pelo menos 44px, também na lista de tarefas.

## Cenários

- CA-09: Abas sublinhadas
- CA-14: "Você" como selo na tabela de membros
- CA-18: Segurança em cards
- CA-19: Geral da organização em cards
- CA-20: Zona de perigo da organização numa caixa só
- CA-23: Alvos de 44px no celular
- CA-73: Enviar a foto pelo botão do avatar do cabeçalho
- CA-74: Trocar ou remover a foto pelo menu do avatar

## Dependências

- `04-tarefas-lista` (merge): o CA-23 confere também a lista de tarefas no celular.
- `03-paginas-de-conta` (merge): os campos de senha da aba Segurança já com o botão de mostrar.
- `06-toasts` (contrato): os avisos das áreas já são toasts; a task não os traz de volta para a página.

## Limites da task

- As ações, os diálogos e as regras de quem vê cada uma não mudam ([Organizações](../../../../docs/web/reference/organizacoes.md), [Páginas de conta](../../../../docs/web/reference/paginas-de-conta.md)).
- As abas continuam sendo links com `aria-current="page"`.
- O botão do avatar vale igual para a foto e para o logo: o `ImageUploadBlock` é um só (`spec.md`, Premissas, Configurações em cards e zona de perigo). Os testes de antes que acionam **Enviar**, **Trocar** e **Remover** passam a usar o botão do avatar e o menu.
