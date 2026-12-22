# Rodada 01 de 06-toasts

## Veredito

- CA-38: atendido
- CA-39: atendido
- CA-40: atendido
- CA-41: atendido
- CA-42: atendido

## Achados

Nenhum. Commit avaliado: `c9b6831ee6a1e963a16bacd30a70427110a00920` (o `HEAD` da worktree).

Por cenário:

- **CA-38**: `toasts.e2e-spec.ts`, "CA-38: …", cria "Agendar reunião" pelo formulário de `/tasks/new` e afirma o toast com um `role="status"` dentro e o texto "Tarefa Agendar reunião criada", a caixa a 24px da direita e de baixo em 1440×900, a URL `/tasks/<id>` sem query e nenhum texto do aviso no `main`. Passa (`evidence/CA-38.md`, execução 1). Fora da suíte, no build de produção (servidor standalone na 3936 e API falsa na 4936), um script Playwright próprio repetiu o fluxo: toast com `role="status"`, gaps de 24/24px e URL sem `notice` nem `title` (execução 3; a captura de tela está na execução 2).
- **CA-39**: o teste espera 4 s com o ponteiro fora, afirma que o toast ainda está lá e que some antes de 6,5 s. Isso separa os 5 s dos 4 s padrão do Sonner. Passa. Fora da suíte, um `MutationObserver` na página mediu 5002 ms do toast até o `data-removed` e 5202 ms até ele sair do DOM; a URL manteve `?q=x` (execução 2).
- **CA-40**: depois do toast, `page.reload()`; nenhum `[data-sonner-toast]` e nenhum texto do aviso. Passa. Fora da suíte, o mesmo resultado (execução 3). A execução 2 de `evidence/CA-40.md` saiu com código 1 por causa do script de verificação, e não do produto: a API falsa já tinha a tarefa "Agendar reunião" da rodada anterior do script, e o formulário recusou o título duplicado ("Já existe uma tarefa com este título na organização"). Com o script `fresh.sh`, que reinicia a API falsa antes de rodar, o mesmo fluxo passou (execução 3).
- **CA-41**: entra sem JavaScript, salva o nome em `/account` e afirma a URL `/account?notice=profile-saved`, "Perfil salvo" como `role="status"` no `main` e nenhum toast. Passa. Fora da suíte, o mesmo resultado, com captura de tela (execuções 2 e 4). O unitário `notice-toast.spec.tsx` confirma que o HTML do servidor tem o alerta dentro de `<noscript>` (execução 3).

Os scripts das verificações fora da suíte (`manual.mjs`, `duration.mjs`, `fresh.sh`) rodaram de um diretório temporário. Há uma cópia deles em `evidence/scripts/`.
- **CA-42**: com JavaScript, `/tasks/<id>?notice=action-refused&problem=email_unverified` e `/tasks?notice=task-gone` mostram o alerta no conteúdo ("Confirme seu email para mudar as tarefas." e "A tarefa não existe mais."), nenhum toast e a URL ainda com o `notice`. Passa, e o script fora da suíte confirma o mesmo, com captura de tela (execuções 2 e 3).

Pela unidade:

- **4. Contrato**: o `NoticeToast({ message, params })` está em `apps/web/src/components/feedback/notice-toast.tsx`. Tira da URL só os `params` e mantém os outros parâmetros e o hash: o unitário cobre isso, e o e2e "keeping the rest of the query" fica em `/tasks?q=relat`. O `<noscript>` traz o alerta de hoje. O `NoticeToaster`, com o `Toaster`, está montado uma vez, no fim de `(app)/layout.tsx`. `action-refused`, `task-gone`, "Confirme seu email" e os avisos do login não usam o `NoticeToast`.
- **5. Limites**: os textos dos avisos não mudaram (só a forma de devolvê-los, com os `params`). Nenhum teste foi removido nem pulado: as contagens de `test(`/`it(` batem arquivo por arquivo, e o diff não tem `.skip`, `.only` nem `.fixme`. As afirmações de hoje mudaram do alerta no conteúdo para o toast, e de `?notice=…` para o caminho sem query, que é o comportamento novo pedido no plano (passo 7). A API e o `openapi.json` não foram tocados. A dependência `sonner` 2.0.8 está prevista em **Ações ⚠️ previstas**; o `next-themes` não entrou no `package.json` nem no lockfile. O `hotkey={[]}` também está previsto. `prefers-reduced-motion` e WCAG 2.4.11 têm teste e passam.
- **6. Convenções**: o `sonner.tsx` usa o `useTheme` de `@/lib/theme/use-theme`, e cada mudança à mão traz o comentário do porquê. O dependency-cruiser passa (`components` não importa `features`). Os caminhos com aviso continuam em `src/lib/navigation.ts`. A interface está em pt-BR ("Notificações"). As portas do e2e foram 3936/4936.
- **7. Checks**: todos rodados por mim nesta worktree e passando. `pnpm lint` (com os passos do turbo também rodados com `--force`: 6/6 e o Prettier ok); `pnpm build --force`, com `apps/web/.next` apagado antes; `pnpm test` (`--force`: API com 223 testes, web com 1056); `pnpm test:int` (`--force`: 108 testes); `pnpm test:e2e` com `E2E_WEB_PORT=3936 E2E_FAKE_API_PORT=4936` (`--force`: API com 309 testes, web com 476, nenhuma falha).

## Observações de convenção

- As linhas de `sonner.tsx` na tabela "O que o template mudou" de `docs/web/reference/componentes.md` ainda não existem. O `breakdown.md` (Pontos de conflito, `apps/web/src/components/ui/`) e o `context.md` (Passos de qualidade) levam essa documentação para a fase `integrate`, então isso não reprova; fica como pendência dela.
- O `spec.md` (CA-41) e o `contract.md` falam em `/account/profile`, mas a aba Perfil fica em `/account`: `PROFILE_SAVED_PATH` é `/account?notice=profile-saved`. O teste segue o caminho real e a decisão Q-021 (3). Vale alinhar o texto do contrato na integração.
- Nos e2e ajustados, o `successToast` entrou no fim da lista de imports de `./support`, fora da ordem alfabética do resto. O Prettier e o lint não reclamam.
- `task-delete.e2e-spec.ts`, "the notice goes away on a tab": a afirmação final (nenhum `status` no conteúdo) continua, mas agora ela já valeria antes de trocar de aba, porque com JavaScript o aviso não fica mais no conteúdo. O comentário novo explica isso, e o teste não perdeu nenhuma afirmação.
- O plano (passo 7) lista `account-danger.e2e-spec.ts` entre os e2e a ajustar, mas ele não mudou e passa: nenhuma afirmação dele dependia do alerta de sucesso.
