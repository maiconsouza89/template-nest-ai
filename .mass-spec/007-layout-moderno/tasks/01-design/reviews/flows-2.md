# Verificação da correção do achado de `flows.md`: o rótulo da trilha em `labels=current`

## Veredito

**Aceito.** O achado de `reviews/flows.md` está corrigido: na variante `current=task, labels=current` (`523:2537`) do `GettingStartedSteps` (`523:2577`), "Primeira tarefa" ocupa uma linha só e fica dentro da variante. A correção não quebrou nada do passo 13 de `plan.md`:

- Nas seis variantes do conjunto, todo texto visível fica numa linha e dentro da variante.
- Nos cinco quadros `getting-started / *`, a trilha é horizontal e fica acima do formulário, dentro do quadro. É uma instância do conjunto, e nada se sobrepõe a ela.
- As duas páginas de telas continuam com 157 e 62 quadros, os mesmos ids e nomes da rodada 02, sem nome repetido. Cada quadro está numa seção de fluxo dentro de uma seção de funcionalidade.

Conferi tudo eu mesmo e não li o relatório da correção (`evidence/figma/flows-fix/`). Li o arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, só leitura, nas páginas Componentes (`22:4`), "Telas no computador" (`22:5`) e "Telas no celular" (`22:6`). Não mudei nada no arquivo.

Os scripts, a saída e as capturas estão em `evidence/figma/flows-2-review/`:

- `check_variants.js`, `check_screens.js` e `baseline_hash.py`: os scripts. `check_screens.js` roda uma vez por página, com `__PAGE__` trocado por `22:5` e por `22:6`.
- `output.md` e `baseline_hash.out`: a saída.
- `component-GettingStartedSteps-523-2577.png` e `gs-*.png`: as capturas.

## Achados

Nenhum.

## O que passou

- **O achado de `flows.md`** (`check_variants.js`, `problems: []`).
  - Em `523:2537`, o rótulo "Primeira tarefa" da etapa atual (instância `523:2568`) agora tem `textAutoResize = WIDTH_AND_HEIGHT`.
  - Ele ocupa 98×20, de x 244 a 342 e de y 32 a 52, numa linha, dentro da variante de 342×52. O desenho do texto vai de 245,5 a 341,5.
  - A variante continua com 342×52, a mesma altura das outras `labels=current`. A trilha da última etapa não cresce mais.
  - Na captura `component-GettingStartedSteps-523-2577.png`, na última linha, "Primeira tarefa" aparece inteiro, numa linha, sob o 4º marcador.
- **As outras cinco variantes não mudaram de comportamento.**
  - `labels=all` (`523:2343`, `523:2419`, `523:2497`): quatro rótulos de 130×20, numa linha, em 520×52.
  - `labels=current` com "Organização" (`523:2381`) e "Convites" (`523:2458`): 85,5×20, numa linha, em 342×52.
  - Os números dos marcadores ficam numa linha, dentro da variante.
  - O rótulo da etapa atual nas variantes `labels=all` continua com `HEIGHT` e 130px. A correção é um override na variante `523:2537`, e o componente da etapa (`GettingStartedStep`, estado `current` `523:2324`) segue como estava para as outras.
- **A trilha nos cinco quadros `getting-started / *`** (`check_screens.js`, `issues: []` nos cinco; capturas `gs-*.png`).
  - Cada quadro tem uma única instância do `GettingStartedSteps`, com auto layout `HORIZONTAL`, no alto do slot `form`.
  - Computador: `463:21762` usa `current=organization, labels=all`; `463:21835` e `463:21938`, `current=invitations, labels=all`; `463:22048`, `current=task, labels=all`.
  - Celular: `464:2891` usa `current=invitations, labels=current`.
  - Os quatro marcadores de 24×24 têm o mesmo `y` e `x` crescente: 513 < 643 < 773 < 903 no computador e 54,8 < 140,3 < 225,8 < 311,3 no celular.
  - Todo o resto do formulário começa abaixo da trilha. O primeiro irmão é o `title`, 20px abaixo, nos cinco quadros.
  - A trilha fica dentro do quadro: 520px centrada em x 720 no computador, e 342px, a largura da coluna, no celular.
  - Nenhum texto ou instância de fora da trilha a cruza (`overlapping: []`), e nenhum texto sai do quadro.
  - Todos os textos da trilha ficam numa linha, dentro dela. No celular, só aparece o nome da etapa atual, "Convites", como pedem o contrato e o `spec.md`, Premissas, Primeiros passos.
  - Nas capturas, a etapa feita (✓ preenchido), a atual (anel na cor primária e nome em destaque) e a que falta (número em cinza) se distinguem. A ordem é "Email confirmado", "Organização", "Convites", "Primeira tarefa".
  - Os campos e os botões dos cinco quadros têm 44px ou mais (`smallControls: []`).
- **Funcionalidades e fluxos** (`check_screens.js`, `problems: []` e `dupNames: []` nas duas páginas).
  - Computador: o primeiro nível tem o "Conventions" e as oito funcionalidades, na ordem do contrato, com 30 fluxos e 157 quadros.
  - Celular: o primeiro nível tem as sete funcionalidades (sem "Paleta de comandos", que não tem quadro de 390), com 27 fluxos e 62 quadros.
  - Todo fluxo é um da lista do contrato para a sua funcionalidade. Nenhum fluxo está vazio, nenhum nó está solto e nenhum quadro está fora da seção do fluxo.
  - Nenhum par de quadros de um fluxo se sobrepõe, nem um par de seções de primeiro nível.
  - Nenhuma seção se chama "Layout moderno" ou tem o nome de assunto de antes.
- **Nomes e ids de antes.**
  - O FNV-1a das linhas "id\tnome" ordenadas dá `3bd88946` no computador e `34888b5d` no celular.
  - `baseline_hash.py` dá os mesmos valores a partir de `evidence/figma/round-02/desktop.tsv` e `mobile.tsv`.
  - Mesma lista, mesma contagem, mesmos ids e mesmos nomes.
- **Instâncias.** Nenhuma instância sem componente principal nas duas páginas (`instancesWithoutMain: 0`).

## Observações (não reprovam)

1. **O rótulo de `523:2537` fica alinhado à borda direita da trilha, e não centrado sob o 4º marcador.**
   - O texto ocupa de x 244 a 342, com o centro em 293. O marcador 4 vai de 295,3 a 319,3, com o centro em 307,3, ou seja, o rótulo está 14px à esquerda do centro do marcador.
   - Foi a saída que `flows.md` sugeriu, porque centrado ele passaria da trilha. Na captura, a leitura sob o marcador não fica prejudicada.
   - Nenhum quadro usa essa variante hoje.
2. **Escopo do "o que os passos 11 e 12 conferiam".**
   - A correção só tocou a variante `523:2537`, que nenhum quadro usa.
   - Não refiz a varredura completa dos passos 11 e 12 nos 219 quadros. Conferi o que a correção poderia afetar: os cinco quadros da trilha (campos de 44px ou mais, nenhum texto fora do quadro), as instâncias sem componente principal nas duas páginas e a lista de quadros.
3. **Versões nomeadas não conferidas.** As ferramentas do MCP que usei não leem o histórico de versões. Por isso, não conferi as versões "layout moderno — antes do wizard e dos fluxos" e "layout moderno — wizard e fluxos" do passo 13.
4. **Correção no meu script.**
   - Na primeira execução, `check_screens.js` comparava nós com `===`. A API devolve objetos diferentes para o mesmo nó, então a própria trilha entrou como irmão do formulário e como nó sobreposto. O script também tomava a linha da etapa como marcador.
   - Corrigi o arquivo para comparar por id e para tomar o nó de 24×24 como marcador. A saída registrada em `output.md` é a da execução corrigida.
5. **Capturas no tema escuro.** As capturas saem no modo Dark escolhido nas páginas, como nas rodadas anteriores.
