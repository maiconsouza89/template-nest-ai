# 09-primeiros-passos: o fluxo de primeiros passos depois de confirmar o email

## Entrega

O fluxo de primeiros passos: a conta `owner` que confirma o email com sessão vai para as três etapas (nome da organização, convites, primeira tarefa), cada uma com a etapa na URL, funcionando sem JavaScript, com Pular e Voltar.

## Cenários

- CA-55: Confirmar o email leva aos primeiros passos
- CA-56: Confirmar o email sem ser owner
- CA-57: Etapa Organização
- CA-58: Etapa Organização com o nome vazio
- CA-59: Etapa Convites com dois emails
- CA-60: Etapa Convites com um email inválido
- CA-61: Etapa Convites com mais de 10 emails
- CA-62: Pular os convites
- CA-63: Etapa Primeira tarefa
- CA-64: Pular a primeira tarefa
- CA-65: Primeiros passos sem JavaScript
- CA-66: Voltar à etapa anterior

## Dependências

- `03-paginas-de-conta` (merge): o molde das páginas de conta, que a página dos primeiros passos usa sem o painel da marca.

## Limites da task

- Renomear, convidar e criar a tarefa usam as rotas que a API já tem, com as regras e as mensagens de hoje; as mensagens novas são as do `spec.md`.
- Os outros casos da confirmação do email não mudam ([Verificar o email](../../../../docs/web/reference/paginas-de-conta.md#verificar-o-email)).
