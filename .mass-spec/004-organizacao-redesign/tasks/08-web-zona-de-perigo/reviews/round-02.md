# Rodada 02 de 08-web-zona-de-perigo

## Veredito

- CA-25: atendido
- CA-26: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido

## Achados

Nenhum. Os dois achados da rodada 01 estão fechados:

- **Achado 1** (a linha de `organization-roles.e2e-spec.ts`): aprovado na Q-08-001. Depois do merge da `07` (Q-08-003), o teste "a member only sees and leaves" continua com `getByRole('button', { name: 'Sair da organização' })`, e é a única diferença do arquivo em relação à integração `5c4440a`. Passa (`evidence/CA-25.md`, execução 5).
- **Achado 2** (a lista do Select longe do campo): corrigido em `16af8e0`, em `apps/web/src/components/ui/dialog.tsx`, como a Q-08-004 permite. O `DialogContent` deixa de centralizar com `-translate-x-1/2 -translate-y-1/2` e passa a centralizar com `inset-0 m-auto h-fit`, com o comentário "Changed by hand, not by the CLI" que o repositório usa nos outros componentes de `ui/`. Sem `transform`, o popup deixa de ser o bloco de contenção da lista `position: fixed` do Select (a documentação do Base UI, pelo Context7, `/websites/base-ui_react`, diz o mesmo: o `transform` de um popup contém os descendentes fixos). O `field-select.tsx` não mudou, a lista continua dentro do diálogo (prop `container`), não há dependência nova, e o diálogo fica no mesmo lugar de antes: (528,324) a 1440px e (16,304) a 390px, as mesmas coordenadas medidas na rodada 01.
  - Por fora do teste, no build standalone contra a API falsa (3918/4918): a lista de **Novo proprietário** abre sobre o campo, com o item escolhido alinhado a ele (distância vertical 0, 5 px de recuo horizontal do Base UI), dentro da largura do diálogo, a 1440px e a 390px (`evidence/CA-27.md`, execução 11 e capturas 15 e 16).
  - O diálogo **Mudar papel** da `07` (CA-16) tinha o mesmo problema e a mesma correção o resolve: a lista de **Papel** abre sobre o campo nas duas larguras (`evidence/CA-27.md`, execução 12 e captura 17).
  - No e2e, `expectListByField` (em `test/e2e/support.ts`) abre a lista a 390px e a 1440px e afirma que ela fica sobre o campo ou a até 8 px dele, dentro da largura do diálogo e cruzando o campo na horizontal; devolve a página ao tamanho de antes. Entra no CA-27 e, como a Q-08-004 aprova, no CA-16. Com as medidas da rodada 01 (lista 326 px abaixo e 533 px à direita do campo), a afirmação falharia. Os demais testes da `07` não mudaram e passam (`pnpm test:e2e`).

## Observações de convenção

- O `expectListByField` entrou no meio de `support.ts`, logo depois de `chooseOption`, e não no fim do arquivo, como pede o `breakdown.md`, Pontos de conflito ("Os helpers novos de `support.ts` entram só no fim do arquivo"). Com a `07` já integrada, não há conflito de merge à vista, e a regra não está nas Convenções do `context.md` nem do plano. Não reprova.
- A troca de `translate` por `inset-0 m-auto h-fit` muda um caso extremo: um `Dialog` mais alto que a janela passa a transbordar só para baixo, e não para cima e para baixo. Nenhum diálogo de hoje chega perto disso (o mais alto mede 292 px a 390px). Vale registrar a mudança feita à mão em `docs/web/reference/componentes.md` na fase `integrate`, como as outras de `ui/`, para ela não se perder num `--overwrite` do CLI.
- O `alert-dialog.tsx` continua centralizado por `translate`. Hoje nenhum `AlertDialog` tem um Select, então não há efeito.
- As observações da rodada 01 que não reprovavam continuam valendo (o email do aviso por campo escondido por candidato; o "Administrador" conferido na página inteira). A do axe com a lista aberta só a 1440px fica em parte resolvida: o `expectListByField` abre a lista a 390px, mas o axe com a lista aberta continua rodando num tamanho só, o padrão do teste do CA-27.
- Checks rodados por mim no `HEAD` `58c347b`, da raiz da worktree, com `E2E_WEB_PORT=3918 E2E_FAKE_API_PORT=4918`, todos com saída 0:
  - `pnpm lint`;
  - `pnpm build`;
  - `pnpm test`: web 793 testes (112 arquivos), API 135;
  - `pnpm test:int`: 88;
  - `pnpm test:e2e`: API 222, web 341, nenhum pulado nem instável.
- Contrato (item 4), conferido de novo: `/organizations/<id>/danger?notice=ownership-transferred&email=caio@example.com` mostra "A propriedade foi transferida para caio@example.com" (`evidence/CA-27.md`, execução 14); os botões "Transferir a propriedade" e "Excluir a organização" abrem os diálogos pelo nome (o e2e de acessibilidade da aba, `evidence/CA-27.md`, execução 10).
- Evidência desta rodada, toda no commit `58c347b`: o e2e de cada cenário (`CA-25.md` execução 5, `CA-26.md` 5, `CA-27.md` 9 e 10, `CA-28.md` 5, `CA-29.md` 5) e a execução por fora do teste (`CA-25.md` 6, `CA-26.md` 6, `CA-27.md` 11 a 14, `CA-28.md` 6, `CA-29.md` 6).
