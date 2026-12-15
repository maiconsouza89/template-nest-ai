# 04-web-convite-indisponivel: o convite com a API fora do ar mostra o cartão com um aviso (#79)

## Entrega

Quem abre o link de um convite com a API fora do ar passa a ver o cartão do convite com o aviso "Não foi possível carregar o convite agora. Tente de novo em instantes." e **Tentar de novo**, em vez da página de erro genérica. Fecha o bug #79.

## Cenários

- CA-33: O convite com a API fora do ar

## Dependências

Nenhuma. Não depende do design: o aviso usa o `Alert` que já existe (`spec.md`, Convite com a API fora do ar). Roda na onda 1.

## Limites da task

- Toca só `apps/web/src/features/invitations/`, os e2e do convite (`invitations`, `sign-up-from-invitation`) e, na API falsa, um controle de teste para o preview responder 503, no fim do arquivo.
- O convite inválido e o limite de requisições continuam como hoje ([Aceitar convite](../../../../docs/web/reference/paginas-de-conta.md#aceitar-convite)).
- A correção de `docs/web/reference/paginas-de-conta.md` cai na fase `integrate`, com o resto da documentação.
