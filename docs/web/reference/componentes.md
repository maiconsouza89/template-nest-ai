# Componentes do web

Referência dos componentes de interface do web: de onde vêm, onde ficam, como entra um novo e o padrão de erros dos formulários. O porquê da escolha está no [ADR 0020](../../adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md).

## shadcn/ui

Os componentes vêm do [shadcn/ui](https://ui.shadcn.com), sobre o [Base UI](https://base-ui.com). A CLI copia o código para o app: ele é do repositório, e o lint, o Prettier e as regras de arquitetura valem para ele.

| Item | Onde |
|---|---|
| Componentes | `apps/web/src/components/ui/` |
| Configuração da CLI | `apps/web/components.json`: estilo `base-nova`, cor base `neutral`, ícones do `lucide-react` |
| Tokens de cor e raio | `apps/web/src/app/globals.css`, em variáveis CSS (`--primary`, `--destructive`, `--radius`) |
| Junção de classes | `cn()`, do pacote `cn`, importado direto pelos componentes |

Para o agente, a skill `shadcn`, em `.claude/skills/`, traz as regras de uso dos componentes e da CLI, e o MCP `shadcn`, do `.mcp.json` da raiz, busca, mostra e instala componentes do registro; veja [Monorepo](../../reference/monorepo.md).

Os que existem hoje: `Alert`, `Badge`, `Button`, `Card`, `Dialog`, `DropdownMenu`, `Field`, `Input`, `Label`, `NativeSelect`, `Separator`, `Spinner` e `Textarea`. O `Label` e o `Separator` entraram como dependências do `Field`. O `Dialog` e o `DropdownMenu` são o modal e o menu da [organização ativa](organizacao-ativa.md); o `NativeSelect` e o `Textarea`, os controles do `FormSelect` e do `FormTextarea`.

O que o template mudou no que a CLI gerou:

- **Sem fonte do Google.** A CLI acrescenta a Geist por `next/font/google`, que baixa a fonte no build. O template a tirou: o build não depende de rede, e a fonte é a `font-sans` padrão do Tailwind.
- **`--destructive` mais escuro** que o do preset. O texto vermelho sobre branco do preset fica em 4,49:1, abaixo dos 4,5:1 do WCAG AA.
- **`Spinner`** com `aria-label="Carregando"`.
- **`Dialog`** com o botão de fechar em pt-BR, "Fechar".
- **`DropdownMenuContent`** com a prop `container`, repassada ao `Portal` do Base UI: o elemento dentro do qual o menu abre. Sem ela, o menu abre no `<body>`, fora de todo landmark, e o axe acusa conteúdo fora de landmark. O menu da organização ativa passa um elemento do cabeçalho, e o menu abre dentro do `banner`. Ao atualizar o componente com `--overwrite`, a prop precisa voltar.

## Adicionar um componente

A partir de `apps/web/`:

```bash
pnpm dlx shadcn@latest add dialog
```

- O arquivo entra em `src/components/ui/`. Rode `pnpm format` depois: a CLI não segue o Prettier do repositório.
- Revise o diff como código seu. Texto visível e `aria-label` ficam em pt-BR.
- Um componente entra quando uma tela pede, e não antes.
- Atualizar um componente é rodar o mesmo comando com `--overwrite` e revisar o diff: nada chega sozinho.

Um componente próprio que não conhece o domínio fica em `src/components/`, fora de `ui/`, desde o primeiro uso, como os de `form/`. Um que conhece fica na feature.

## Erros de formulário

Os formulários de login e de cadastro, `login/login-form.tsx` e `register/register-form.tsx`, em `apps/web/src/features/auth/`, são os exemplos. O que todo formulário divide não conhece o domínio e fica fora das features, pronto para a próxima:

| Arquivo | O que tem |
|---|---|
| `src/lib/form/use-field-checks.ts` | O hook `useFieldChecks()`: junta os erros que a Server Action devolveu aos que o navegador confere, e devolve as props de cada campo, as linhas do alerta e o `onSubmit`. Confere `<input>`, `<textarea>` e `<select>`. Todo campo é `required`, menos os da opção `optional`, que o formulário pode enviar vazios. |
| `src/components/form/field-frame.tsx` | `FieldFrame`: o que todo campo tem em volta do controle, qualquer que ele seja: o rótulo, a descrição e o erro, e o `id`, o `aria-invalid` e o `aria-describedby` que o controle recebe. |
| `src/components/form/form-field.tsx` | `FormField`: um campo com um `<input>`, sobre o `FieldFrame`. |
| `src/components/form/form-textarea.tsx` | `FormTextarea`: um campo com um `<textarea>`, o `Textarea` do shadcn/ui. |
| `src/components/form/form-select.tsx` | `FormSelect`: um campo com o `<select>` do navegador, o `NativeSelect` do shadcn/ui, e as escolhas em `options` (`{ value, label }`). |
| `src/components/form/form-alert.tsx` | `FormAlert`: o alerta do topo, com a lista dos campos inválidos ou o erro do formulário. |
| `src/lib/form/form-state.ts` | `FormState`, o que a Server Action devolve, `FieldMessages`, e `issueFieldErrors()` e `refusedMessages()`, que montam os erros por campo do Zod e da API. |
| `src/lib/form/form-data.ts` | `textOf()`, o texto de um campo do `FormData` na Server Action. |
| `src/components/form/next-input.tsx` | `NextInput`: o `next` da URL num campo escondido, dentro do próprio `<Suspense>`. |

Cada formulário declara os campos, os rótulos e as mensagens num arquivo `*-form-state.ts`, na feature, que o navegador e a Server Action importam. As mensagens que os formulários da conta repetem, as do email e os limites da senha nova, ficam em `features/auth/account-fields.ts`.

| Situação | Como aparece |
|---|---|
| Erro de um campo | Mensagem abaixo do campo (`FieldError`), com `data-invalid` no `Field` e `aria-invalid` e `aria-describedby` no input. Depois de uma tentativa de envio, também uma linha no `Alert` do topo, com link para o campo. |
| Erro do formulário inteiro, como senha errada | Só o `Alert` do topo. |
| Sucesso que muda de página | `Alert` de sucesso na página de destino; veja [Avisos entre páginas](paginas-de-conta.md#avisos-entre-páginas). |
| Estado da conta, como o email não verificado | `Badge`. |

- **Sem os balões do navegador:** o `<form>` tem `noValidate`. A validação do HTML continua sendo a fonte da checagem no navegador: o formulário lê o `validity` do input e mostra a própria mensagem, em pt-BR.
- **Quando a checagem roda:** ao sair do campo e ao enviar, nunca enquanto o usuário digita. Um campo vazio só vira erro no envio. Sair do campo para o botão de enviar, ou para um link do formulário, como o **Esqueci a senha** do login, não mostra a mensagem: ela empurraria o botão ou o link para fora do clique.
- **Os `id` dos campos** vêm do `useId()` do React. Com Cache Components, a página anterior continua no documento, escondida, e dois formulários com um campo `email` teriam o mesmo `id`.
- **Foco:** depois de um envio com erro, o foco vai para o `Alert`.
- **Sem JavaScript:** o formulário vai ao servidor, e a Server Action devolve os mesmos erros, com as mesmas mensagens. Para isso o formulário fica no HTML pré-renderizado, fora de `<Suspense>`.
- **Toast nunca mostra erro.**
- **`<select>`:** o `FormSelect` monta um `<select>` novo a cada `defaultValue` (`key`). O React só lê o `defaultValue` quando o `<select>` monta, e o reset do formulário depois de uma Server Action o deixaria na primeira opção.
- **Um controle novo** entra como o `FormTextarea`: o controle dentro do `FieldFrame`, recebendo as props que ele passa. As props de `fieldProps()` servem a qualquer um deles.
- **Campo opcional:** o formulário passa os nomes em `optional` ao `useFieldChecks()`, como os de [tarefas](tarefas.md#nova-tarefa) com a descrição e o prazo.

De onde vêm as regras:

| Camada | O que confere |
|---|---|
| Navegador | Só os limites que os atributos HTML repetem (`required`, `type="email"`, `minLength`, `maxLength`). |
| Server Action, com Zod | Só a forma e o que impede uma chamada que não pode dar certo. |
| API | As regras dos campos. Um 400 `validation_error` vira erro no campo de cada `errors[].path`. |

As mensagens dos erros da API saem de `apps/web/src/lib/api/problems.ts`:

| Função | O que devolve |
|---|---|
| `problemMessage(problem, messages)` | O texto em pt-BR do código do problema: o de `messages`, que é o que o código quer dizer naquele formulário, ou o que todo formulário divide (`too_many_requests`). Para o resto, e para a API fora do ar, "Algo deu errado. Tente de novo." |
| `problemFieldErrors(problem, messages, fields)` | Os erros por campo de um `validation_error`, ou `null` para outro problema. |
| `problemCode(problem)` | O `<código>` de `/problems/<código>`. |

O `detail` do problema, em inglês, nunca vai para a tela.

## Confirmação

O `ConfirmCard`, de `apps/web/src/components/confirm/confirm-card.tsx`, é o passo que pergunta antes de uma ação destrutiva. Não é um diálogo: a página o renderiza no lugar da ação quando a URL pede, e ele funciona como um formulário comum.

| Prop | O que é |
|---|---|
| `question` | O que vai acontecer, montado com dados da API, nunca da query string. |
| `action` | A Server Action da confirmação, que redireciona ao terminar. |
| `hidden` | O que a ação lê do formulário; cada chave vira um `<input type="hidden">`. |
| `confirmLabel` | O texto do botão que confirma, na variante `destructive`. |
| `backHref` | Para onde o link **Voltar** leva: a página sem o passo. |

Quem o usa hoje são as [páginas de organizações](organizacoes.md#confirmação) e a [exclusão de uma tarefa](tarefas.md#excluir).

## Acessibilidade

O e2e roda o `@axe-core/playwright` em cada página de formulário, com e sem erro, e falha com qualquer violação; veja [Testes](testes.md#acessibilidade).
