# Rodada 01 de 08-web-perfil

## Veredito

- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-28: atendido

## Achados

Nenhum. O que foi conferido no commit `8d944d430da76c2416bc85b142f6814222db0ad8`:

- **Cenários.** Cada um tem um e2e em `apps/web/test/e2e/account-profile.e2e-spec.ts`, com o ID e `(005-conta-redesign)` no nome, que exercita o Dado / Quando / Então inteiro: CA-24 entra pelo item **Conta** do menu e afirma a URL, o nome, o email, o avatar "AS", as três abas em ordem e `aria-current` só em Perfil; CA-25 parte de "Sem nome", salva e afirma o aviso, a URL `?notice=profile-saved`, o cabeçalho, o nome acessível do menu da conta e "Olá, Ana!" no Início; CA-26 cria a conta pelo cadastro, tira o nome e afirma "Sem nome", o email e "AN" no cabeçalho e no menu, **Salvar** desabilitado, habilitado ao digitar e desabilitado de novo, e "Olá!"; CA-28 afirma o badge para Ana `admin` e a ausência de "Administrador", "Usuário" e "Papel" para Bia `user`. Rodei cada um isolado (evidência) e a suíte inteira.
- **Por fora do teste.** Um script próprio (`evidence/support/exercise.mjs`), com o Playwright, contra o servidor standalone do build de produção e a API falsa nas portas da task (3928/4928), refez os quatro cenários sem usar os helpers do e2e e gravou as telas (`evidence/CA-*.png`). Tudo bateu.
- **Contrato.** `/account`, `/account/security` e `/account/danger` existem, com o layout lendo a conta e montando cabeçalho e abas; `PROFILE_SAVED_PATH` é `/account?notice=profile-saved` e mostra "Perfil salvo"; o `<noscript>` traz exatamente "Para gerenciar a conta, ligue o JavaScript do navegador." nas abas Segurança e Zona de perigo e não no Perfil (e2e sem JavaScript); consome o `Person` e as iniciais da `07-web-pessoas`.
- **Limites.** As ações ⚠️ do diff são as três previstas no plano: `organization-tabs.tsx` sobre `LinkTabs` e `rename-organization-form.tsx` com `useFieldValue` de `src/lib/form/` (e2e de organizações passam sem alteração); `register-form-state.ts` importando de `src/lib/form/account-name.ts`, com os mesmos textos e limites; `auth.e2e-spec.ts` mudando só a asserção do papel e da data. Os textos do alerta do formulário e a posição dos selos no cabeçalho estão em Q-08-001, respondida. Nenhum teste existente foi pulado; o único removido, `account-details-view.spec.tsx`, sai com a view que o plano retira, e o que ele afirmava (selo de email não verificado) está em `account-header.spec.tsx`.
- **Convenções.** Rota bloqueante (`instant = false` no layout e nas três páginas, conta lida fora de `<Suspense>` com `await connection()`, `refresh()` antes do `redirect()` em `redirect-to-account.ts`); avisos de `auth` e `invitations` entram pela página; `account-tab.tsx` recebe o conteúdo por `children`; `src/lib/` e `src/components/navigation/` sem import de feature; "Sem nome" nunca trocado pelo email; helper no fim de `support.ts` num bloco da task e o controle da API falsa marcado `(08-web-perfil)`. O `pnpm lint` (dependency-cruiser incluído) passa.
- **Checks**, rodados por mim, cada código de saída gravado à parte, depois de apagar `apps/web/.next` e forçar o build: `pnpm exec turbo run lint check-types lint:arch --force` 0, `pnpm exec prettier --check .` 0, `pnpm lint` 0; `pnpm exec turbo run build --force` 0; `pnpm exec turbo run test --force` 0 (API 181, web 873); `pnpm test:int` 0 (101); `E2E_WEB_PORT=3928 E2E_FAKE_API_PORT=4928 pnpm test:e2e --env-mode=loose` 0 (API 272, web 385).

## Observações de convenção

- `account-tab.tsx` não chama `getCurrentUser(accountTabPath(tab))` direto, como o plano descreve: lê `fetchUser(token)` e, sem conta, renderiza `GoToLogin` (que chama `getCurrentUser`) dentro de um `<Suspense>`, com o comentário de que a resposta já começou no layout. O efeito é o mesmo (os três e2e "goes to the login without a session, and back" passam, e com a API fora o erro sobe como antes), mas é um desenho diferente do de `organization-tab.tsx`, que redireciona direto; vale registrar o motivo na documentação da `integrate` (`arquitetura.md`, Rota bloqueante).
- `features/auth/email-verification/email-verification-status.tsx` ganhou `wrap-anywhere` no parágrafo do alerta "Confirme seu email", para um email longo não transbordar no celular. É só estilo, no alerta que aparece na aba Perfil, e não muda comportamento de página de autenticação; não está listado no plano.
- O selo "Email não verificado" e o badge "Administrador do sistema" ficam no cabeçalho da área (via os slots novos `nameEnd`/`emailEnd` do `Person`) e não na view `AccountProfile`, como o plano dizia; segue o quadro do Figma e está registrado em Q-08-001.
- No HTML do servidor, antes de hidratar, **Salvar** vem habilitado (visível na captura `CA-28-03-CA-28-ana.png`, tirada logo após o carregamento); é o comportamento previsto para o formulário funcionar sem JavaScript, e o CA-26 confirma que ele desabilita após a hidratação.
