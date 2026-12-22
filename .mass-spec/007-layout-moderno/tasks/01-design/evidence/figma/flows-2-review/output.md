# Saída dos scripts da verificação flows-2

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), lido em 2026-12-18 pelo MCP do Figma (`use_figma`, só leitura).

## `check_variants.js` (página Componentes, `22:4`, conjunto `GettingStartedSteps` `523:2577`)

`problems: []`. Todo texto visível das seis variantes fica numa linha (altura 20 com `lineHeight` 20, ou 16 com 16) e dentro da variante, pela caixa e pela área desenhada (`absoluteRenderBounds`).

| Variante | Id | Tamanho | Rótulos visíveis (x relativo à variante, largura, linhas) |
|---|---|---|---|
| current=organization, labels=all | 523:2343 | 520×52 | Email confirmado 0/130/1 · Organização 130/130/1 · Convites 260/130/1 · Primeira tarefa 390/130/1 |
| current=organization, labels=current | 523:2381 | 342×52 | Organização 85,5/85,5/1 |
| current=invitations, labels=all | 523:2419 | 520×52 | Email confirmado · Organização · Convites · Primeira tarefa, 130 cada, 1 linha |
| current=invitations, labels=current | 523:2458 | 342×52 | Convites 171/85,5/1 |
| current=task, labels=all | 523:2497 | 520×52 | Email confirmado · Organização · Convites · Primeira tarefa, 130 cada, 1 linha |
| current=task, labels=current | 523:2537 | 342×52 | **Primeira tarefa 244/98/1**, `textAutoResize = WIDTH_AND_HEIGHT`, caixa 244..342 × 32..52; desenho 245,5..341,5 |

Os números dos marcadores ("2", "3", "4") têm 8×16, numa linha, dentro da variante. Em 523:2537 o rótulo é override na instância da etapa `state=current` (`523:2568`); nas variantes `labels=all` o rótulo da etapa atual continua `HEIGHT` com 130px, ou seja, o componente da etapa (`523:2324`) não mudou para elas.

## `check_screens.js` (corrida corrigida; ver Observações de `reviews/flows-2.md`)

### Telas no computador (`22:5`)

- Primeiro nível: `FRAME:Conventions`, Autenticação, Convites, Shell, Tarefas, Organizações, Conta, Paleta de comandos, Primeiros passos.
- `frames: 157`, `dupNames: []`, `problems: []` (nada solto, nenhum fluxo vazio, nenhum quadro fora do fluxo, nenhum fluxo fora da funcionalidade, nenhuma sobreposição entre quadros de um fluxo nem entre funcionalidades), `instancesWithoutMain: 0`.
- `idNameHash: 3bd88946`.
- Fluxos (quadros): Autenticação > Entrar 8, Criar conta 6, Confirmar o email 6, Esqueci a senha 4, Redefinir a senha 4; Convites > Cadastro a convite 1, Aceitar convite 4; Shell > Início 3, Menu lateral 3, Menu da conta e tema 3, Seletor de organização 2, Página não encontrada e erro 2; Tarefas > Lista 9, Criar tarefa 8, Ver tarefa 6, Editar tarefa 3, Excluir tarefa 1; Organizações > Lista 6, Criar organização 4, Geral e logo 10, Membros 11, Convites da organização 6, Zona de perigo 8; Conta > Perfil e foto 15, Segurança 8, Zona de perigo 6; Paleta de comandos > Paleta 3, Atalhos 1; Primeiros passos > Etapas 4, Cartão no menu lateral 2.

| Quadro | Id | Variante da trilha | Trilha (x, y, w×h no quadro) | Marcadores 24×24 (x; y) | Topo do formulário (1º irmão) | Folga | `issues` |
|---|---|---|---|---|---|---|---|
| getting-started / organization / 1440 | 463:21762 | current=organization, labels=all | 460, 336, 520×52, `HORIZONTAL`, no slot `form` | 513 < 643 < 773 < 903; 336 | 408 (`title`) | 20 | [] |
| getting-started / invitations / 1440 | 463:21835 | current=invitations, labels=all | 460, 234, 520×52 | 513 < 643 < 773 < 903; 234 | 306 (`title`) | 20 | [] |
| getting-started / invalid-email / 1440 | 463:21938 | current=invitations, labels=all | 460, 194, 520×52 | 513 < 643 < 773 < 903; 194 | 266 (`title`) | 20 | [] |
| getting-started / task / 1440 | 463:22048 | current=task, labels=all | 460, 304, 520×52 | 513 < 643 < 773 < 903; 304 | 376 (`title`) | 20 | [] |

Nos quatro: todos os textos da trilha numa linha e dentro dela; `overlapping: []`; nenhum texto fora do quadro; `smallControls: []`.

### Telas no celular (`22:6`)

- Primeiro nível: Autenticação, Convites, Shell, Tarefas, Organizações, Conta, Primeiros passos.
- `frames: 62`, `dupNames: []`, `problems: []`, `instancesWithoutMain: 0`.
- `idNameHash: 34888b5d`.
- Fluxos (quadros): Autenticação > Entrar 6, Criar conta 6, Confirmar o email 6, Esqueci a senha 4, Redefinir a senha 4; Convites > Cadastro a convite 1, Aceitar convite 4; Shell > Início 2, Menu lateral 1, Menu da conta e tema 1, Página não encontrada e erro 2; Tarefas > Lista 2, Criar tarefa 2, Ver tarefa 1, Editar tarefa 1, Excluir tarefa 1; Organizações > Lista 1, Criar organização 1, Geral e logo 3, Membros 1, Convites da organização 1, Zona de perigo 3; Conta > Perfil e foto 3, Segurança 1, Zona de perigo 2; Primeiros passos > Etapas 1, Cartão no menu lateral 1.

| Quadro | Id | Variante | Trilha | Marcadores (x; y) | Topo do formulário | Folga | `issues` |
|---|---|---|---|---|---|---|---|
| getting-started / invitations / 390 | 464:2891 | current=invitations, labels=current | 24, 88, 342×52, `HORIZONTAL`, no slot `form` | 54,8 < 140,3 < 225,8 < 311,3; 88 | 160 (`title`) | 20 | [] |

Textos da trilha: "3", "Convites" (195..280,5, uma linha), "4". `overlapping: []`, nenhum texto fora do quadro, `smallControls: []`.

## `baseline_hash.py` (`baseline_hash.out`)

FNV-1a das linhas "id\tnome" ordenadas de `round-02/desktop.tsv` e `round-02/mobile.tsv`, sem o "Conventions":

```
round-02/desktop.tsv 157 3bd88946
round-02/mobile.tsv 62 34888b5d
```

Iguais aos `idNameHash` das duas páginas: mesma lista de ids e nomes.
