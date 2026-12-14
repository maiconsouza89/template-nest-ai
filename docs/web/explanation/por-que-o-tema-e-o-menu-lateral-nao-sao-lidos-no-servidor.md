# Por que o tema e o menu lateral não são lidos no servidor

O web lembra duas preferências entre visitas: o [tema](../reference/tema.md), no `localStorage`, e o [menu lateral recolhido](../reference/shell.md#o-estado-lembrado), num cookie. O servidor não lê nenhuma das duas. Quem as aplica é um script inline, que roda no navegador antes da primeira pintura. Este documento discute por que o template chegou aqui, o que a escolha compra e o que ela custa. A decisão foi tomada na spec `002-redesign-saas` (`.mass-spec/002-redesign-saas/questions.md`, Q-010).

## O conflito

O web usa Cache Components: o `next build` pré-renderiza tudo o que não depende da requisição, e o resto chega por streaming, dentro de `<Suspense>`. Um formulário fica no HTML pré-renderizado, fora de `<Suspense>`, e por isso funciona sem JavaScript; veja [Arquitetura](../reference/arquitetura.md#cache-components).

O tema vale no `<html>`, e o menu lateral envolve todas as páginas do shell. Para o servidor entregar a página já no tema e no estado certos, o layout raiz, ou o do shell, teria de ler um cookie. Ler um cookie no layout torna dinâmicas todas as páginas abaixo dele: nada mais seria pré-renderizado, e os formulários sairiam do HTML que chega primeiro.

A outra saída ingênua, ler a preferência no navegador depois da hidratação, num `useEffect`, deixa a página aparecer no tema padrão e trocar logo depois: o flash que o critério da spec proibia.

## O que foi considerado

| Caminho | Por que não |
|---|---|
| Ler o cookie no servidor e deixar as páginas com sessão dinâmicas | Perde a pré-renderização e os formulários sem JavaScript, em troca de um HTML que já vem no estado certo. |
| A biblioteca `next-themes`, que a skill `shadcn` indica para o tema no Next (`.claude/skills/shadcn/customization.md`) | Também aplica o tema por um script inline antes da pintura. A escolha foi não acrescentar uma dependência para o que o guia do Next mostra em poucas linhas. |
| Um script inline escrito à mão, como no guia do Next | A escolha. |

O guia é o `node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`, da versão instalada do Next. Ele mostra o mesmo padrão para o tema e para o estado de uma interface guardado no navegador.

## O desenho de agora

- **O servidor entrega um padrão:** o tema Sistema e o menu lateral aberto. O HTML é o mesmo para todo mundo, e continua pré-renderizado.
- **Um script inline corrige o DOM antes da pintura.** O do tema fica no `<head>` e põe a classe no `<html>`. O do menu lateral é o primeiro filho do próprio menu, e o marca como recolhido antes de o navegador analisar o conteúdo dele.
- **O React hidrata o que a página já mostra.** O estado inicial do menu lateral sai do mesmo cookie, lido no navegador; o `suppressHydrationWarning` cobre os atributos que o script mudou.
- **O tema Sistema é CSS.** Sem classe no `<html>`, o `prefers-color-scheme` decide. Por isso ele segue o sistema operacional sem recarregar, e vale também sem JavaScript.

O menu lateral guarda o estado num cookie, e não no `localStorage`, porque o componente do shadcn/ui já grava esse cookie. O cookie chega ao servidor em toda requisição, e o servidor o ignora.

## O que custa

**O lugar do script é parte do contrato.** Na primeira versão, o script do menu lateral ficava depois do botão da barra do topo, cerca de 8,5 KB depois do menu no HTML. Numa rede lenta, o navegador pintava o menu aberto e animava até recolhido. O conserto foi pôr o script dentro do menu, pela prop `stateScript`, acrescentada à mão ao componente do shadcn/ui.

**Mudanças à mão num componente gerado.** O `sidebar.tsx` tem quatro: a validade do cookie, o `SameSite=Lax`, o `suppressHydrationWarning` e a prop `stateScript`. Um `shadcn add sidebar --overwrite` as desfaz, e o defeito da rede lenta volta. Elas estão listadas em [Componentes](../reference/componentes.md#o-que-o-template-mudou).

**Código que roda duas vezes.** O script e o React usam as mesmas funções (`readTheme()`, `applyTheme()`, `isSidebarCollapsed()`), e o script as executa a partir do código-fonte delas. Uma função dessas não pode depender de nada fora do próprio corpo: um import quebraria o script sem quebrar o build.

**Desenvolvimento diferente de produção.** O remount do Strict Mode, só em desenvolvimento, tira do `<html>` a classe que o script pôs. O `useThemeSync()` a põe de volta.

**Teste de quadro a quadro.** Um teste que só confere o estado final passa mesmo com o flash. Os e2e do menu recolhido e do tema lembrado gravam o estado de cada quadro, com a rede limitada a cerca de 400 kbps, em três carregamentos; veja [Testes](../reference/testes.md#o-primeiro-quadro).

**Preferência do navegador, e não da conta.** Outro navegador da mesma conta começa no padrão. Guardar a preferência na conta exigiria a API, e o desenho de agora não a lê de lugar nenhum além do navegador.
