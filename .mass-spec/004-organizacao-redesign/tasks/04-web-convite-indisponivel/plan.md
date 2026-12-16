# Plano de 04-web-convite-indisponivel

## Desenho

- **`apps/web/src/features/invitations/preview-invitation.api.ts`**
  - `InvitationPreviewResult` ganha o estado `{ status: 'unavailable' }`: a API não respondeu, respondeu 5xx, ou deu outra resposta que a página não sabe tratar.
  - A chamada passa por `answerOf()`, de `apps/web/src/lib/api/answer.ts`, que não lança. Com isso, a função não lança mais, como toda função de dados ([Arquitetura do web](../../../../docs/web/reference/arquitetura.md)).
  - A tradução continua a de hoje: 200 é `pending`, 422 e 400 são `invalid`, 429 é `limited`. Qualquer outra resposta, ou nenhuma, é `unavailable`.
  - O timeout de 5 segundos continua.
  - O comentário da função deixa de dizer que ela lança.
- **`apps/web/src/features/invitations/invitation-unavailable.tsx`**
  - Ganha o estado `unavailable`: o alerta "Não foi possível carregar o convite agora." com a descrição "Tente de novo em instantes.". Os textos são os do `spec.md`, Convite com a API fora do ar, divididos entre o título e a descrição do `Alert`, como os outros dois estados.
  - Abaixo do alerta fica o link **Tentar de novo**, com o estilo de botão (`buttonVariants`), para o mesmo endereço da página com o token. Um link funciona sem JavaScript e recarrega a página no servidor.
  - O componente recebe o `href` de quem o usa, porque as duas páginas têm endereços diferentes.
- **`accept-invitation.tsx` e `previewed-invitation.tsx`:** passam a `InvitationUnavailable` o endereço da própria página com o token: `/accept-invitation?token=<token>` e `/register?invitation=<token>`. O endereço é montado com `encodeURIComponent`. Se `src/lib/navigation.ts` já tiver o caminho, ele é reaproveitado.
- **`apps/web/test/fake-api.ts`:** um controle de teste novo, `POST /__invitations/unavailable`, que faz o preview responder 503 até o `DELETE /__invitations/unavailable` ou o próximo `DELETE /__auth`, no molde do `POST /__invitations/limit`. O `DELETE /__invitations/unavailable` existe porque o `DELETE /__auth` também esquece os convites, e o teste precisa do convite depois que a API volta. Ganha uma linha no comentário do topo.

## Passos

1. **Aceitação, em `apps/web/test/e2e/invitations.e2e-spec.ts` e em `sign-up-from-invitation.e2e-spec.ts`:** um teste `CA-33` em cada arquivo, com um convite válido e `POST /__invitations/unavailable`.
   - A página mostra "Não foi possível carregar o convite agora." e "Tente de novo em instantes.", com o link **Tentar de novo**.
   - A página não mostra "Algo deu errado".
   - Depois do `DELETE /__invitations/unavailable`, o clique em **Tentar de novo** mostra o convite.

   Ao fim, os dois falham, porque a página de erro genérica aparece.
2. **Unitário, em `preview-invitation.api.spec.ts`**, contra a API falsa: o 503 dá `{ status: 'unavailable' }`, e a falta de resposta (a API falsa parada, ou uma porta fechada, como nos outros specs de dados que testam o `answerOf`) também. Os casos de hoje continuam.
3. **Teste de view** de `invitation-unavailable`, com o Testing Library, se o arquivo já tiver um, ou um novo: o estado `unavailable` mostra os dois textos e o link com o `href` recebido.
4. **Implementação:** a função de dados, o componente e as duas páginas. Ao fim, os passos 1 a 3 passam.
5. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3914 e 4914 (`breakdown.md`, Recursos isolados).

## Convenções

- Uma função de dados devolve o resultado e não lança; quem a usa decide o que mostrar (`docs/web/reference/arquitetura.md`, A divisão dentro de uma feature; `apps/web/src/lib/api/answer.ts`).
- Os textos visíveis ficam em pt-BR, e o alerta usa o `Alert` de `src/components/ui/` com `variant="destructive"`, como os estados vizinhos (`apps/web/src/features/invitations/invitation-unavailable.tsx`).
- O commit é `fix(web/invitations): …`, com `Closes #79` no corpo (`CONTRIBUTING.md`, Escopos).

## Ações ⚠️ previstas

Nenhuma.
