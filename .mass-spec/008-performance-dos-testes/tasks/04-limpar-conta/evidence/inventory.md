# Inventário dos e2e da conta

`E2E_WORKERS=1 pnpm --filter web exec playwright test --list` nos cinco arquivos: **70** testes antes da limpeza, como no `spec.md`. Pela regra de `docs/web/reference/testes.md`, "O que vai em cada camada": **44** ficam e **26** saem. O sufixo `(005-conta-redesign)` dos nomes foi omitido.

Os caminhos do Vitest partem de `apps/web/src/features/`, salvo os de `components/` e de `lib/`, que partem de `apps/web/src/`.

## `account-a11y.e2e-spec.ts` (2, ficam 2)

| Teste | Regra | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|
| CA-40 …no violation, in the light theme | As três abas, os cadastros e os diálogos não têm violação, no tema Claro | fica | acessibilidade; dono das leituras |
| CA-40 …no violation, in the dark theme | O mesmo, no tema Escuro | fica | acessibilidade; dono das leituras |

## `account-danger.e2e-spec.ts` (16, ficam 10)

| Teste | Regra | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|
| CA-36: the Danger zone blocked | A aba bloqueada mostra o alerta com o link e o botão desabilitado | fica | Server Component assíncrono |
| CA-37: deletes the account through the web | A exclusão apaga a conta e a organização só dela, encerra a sessão e avisa no login | fica | caminho feliz; ganhou a asserção do email |
| CA-38: the wrong password in the dialog of the deletion | A senha errada aparece no campo, e o diálogo fica | fica | **o erro do formulário da exclusão** |
| an account of no organization sees no list | Sem organização que vá junto, o diálogo não tem lista | candidato a sair | `account/deletion/delete-account.spec.tsx`: "has no list when no organization goes with the account" |
| the empty password asks for it and does not call the API | A senha vazia é pedida, sem chamar a API | candidato a sair | `account/deletion/actions.spec.ts`: "asks for the password, and does not call the API, without one" |
| an organization that blocks since the page opened shows in it | O 409 traz as organizações que bloqueiam para dentro do diálogo | candidato a sair | `account/deletion/actions.spec.ts`: "reads again the organizations that block it, on a 409"; `delete-account.spec.tsx`: "shows the organizations that block it since the page opened, and holds "Excluir conta"" |
| another refusal of the API stays in it | Outra recusa da API fica no diálogo | candidato a sair | `account/deletion/actions.spec.ts`: "keeps another refusal in the dialog"; `delete-account.spec.tsx`: "keeps another refusal in the dialog, open to try again" |
| opens again without the refusal nor the password | O diálogo abre de novo limpo | candidato a sair | `account/deletion/delete-account.spec.tsx`: "opens again without the refusal nor the password" |
| the deletion sends the email | A exclusão chega à API, que manda o email | candidato a sair | e2e, `account-danger`: "CA-37 (005-conta-redesign): deletes the account through the web", que ganhou a asserção do email |
| without JavaScript: the tab shows the card and tells to turn JavaScript on | Sem JavaScript, o cartão aparece com o aviso | fica | sem JavaScript |
| without JavaScript: the blocked tab shows the alert | Sem JavaScript, o alerta do bloqueio aparece | fica | sem JavaScript |
| on a phone, the widest name of an organization fits the card and the dialog | O nome mais largo cabe a 390px | fica | layout |
| the tab Danger zone has no violation, in the light theme | O erro no diálogo e a aba bloqueada não têm violação, no tema Claro | fica | acessibilidade |
| the tab Danger zone has no violation, in the dark theme | O mesmo, no tema Escuro | fica | acessibilidade |
| "Excluir conta" under the pointer keeps the contrast, in the light theme | O hover do botão destrutivo tem contraste, no tema Claro | fica | acessibilidade |
| "Excluir conta" under the pointer keeps the contrast, in the dark theme | O mesmo, no tema Escuro | fica | acessibilidade |

## `account-photo.e2e-spec.ts` (12, ficam 8)

| Teste | Regra | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|
| CA-30: sends the photo, and the avatars of the block and of the account menu show it | O envio salva a foto, que aparece no bloco e no menu | fica | caminho feliz do envio |
| CA-31: Salvar shows "Salvando…", disabled, until the answer | O botão espera a resposta, desabilitado | fica | o diálogo de recorte depende do canvas, que o jsdom não tem |
| CA-32: with a photo, "Alterar foto", described by the note, opens "Trocar foto" and "Remover" | Com foto, o botão abre o menu com os dois itens | candidato a sair | `account/profile/account-photo.spec.tsx`: "CA-32: with a photo, …" |
| CA-33: removes the photo, with no confirmation | A remoção tira a foto, sem confirmar | fica | caminho feliz da remoção |
| CA-34: a GIF, or a JPEG of 11 MB, is refused in the line under the name, and no dialog opens | O arquivo que o navegador recusa aparece na linha, sem diálogo | candidato a sair | `components/image-upload/image-upload-block.spec.tsx`: "refuses a GIF in the line under the name, and opens no dialog" e "refuses a JPEG of 11 MB …" |
| CA-35: the 422 of the API stays in the dialog | A recusa da API aparece no diálogo, que fica | fica | **o erro do formulário da foto** |
| CA-36: the 503 of the API stays in the dialog | O 503 tem a sua mensagem no diálogo | candidato a sair | `account/profile/photo-actions.spec.ts`: "CA-36: tells the 503 of the API in the dialog"; a chegada ao diálogo, no e2e CA-35 |
| CA-37: an account without its email verified sees the notice, and no button | Sem email verificado, há o aviso e nenhum botão | candidato a sair | `account/profile/account-photo.spec.tsx`: "CA-37: an account without its email verified sees the initials and the notice, and no button" |
| CA-38: the crop of a wide photo, at the smallest zoom, covers the round frame | O recorte cobre a moldura, sem pixel transparente | fica | só o navegador desenha o recorte |
| without JavaScript: CA-43 … | A linha pede o JavaScript, e o nome se salva | fica | sem JavaScript |
| the block and the dialog of the crop have no violation, in the light theme | O bloco, o diálogo e o erro nele não têm violação, no tema Claro | fica | acessibilidade |
| the block and the dialog of the crop have no violation, in the dark theme | O mesmo, no tema Escuro | fica | acessibilidade |

## `account-profile.e2e-spec.ts` (22, ficam 12)

| Teste | Regra | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|
| CA-24: the tabs of the area of the account | O menu da conta leva à área, com o cabeçalho e as três abas | fica | Server Component assíncrono e navegação; ganhou o clique nas outras duas abas |
| CA-25: saves the name in the tab Profile | Salvar o nome o mostra no cabeçalho, no menu e no início | fica | caminho feliz |
| CA-26: the account without a name | Sem nome, a conta é "Sem nome", nunca o email, e Salvar espera por um | candidato a sair | `account/account-header.spec.tsx`: "shows "Sem nome" for an account without a name, in gray, never the email"; e2e, `home`: "shows "Sem nome" in gray, and the email below it, without a name"; `home/home-greeting-view.spec.tsx`: "greets an account without a name with "Olá!", with its email"; `account/profile/profile-form.spec.tsx`: "CA-26 (005-conta-redesign): …" |
| CA-28: the role in the system in the tab Profile | Só um admin do sistema tem o selo do papel | candidato a sair | `account/account-header.spec.tsx`: "CA-28 (005-conta-redesign): marks an admin of the system" e "shows the name, the email and the avatar, and no role of a user" |
| shows the email only to read, and when the account was created | O email é só para ler, e a data de criação aparece | candidato a sair | `account/profile/profile-form.spec.tsx`: "shows the email only to read"; `account-profile.spec.tsx`: "shows the form, and the day the account was created, in Brazil"; os dados que a página passa, em e2e, `account-profile`: "without JavaScript: shows the area, and saves the name" |
| marks an email that is still to be verified, by the email of the header | A aba mostra o selo e o aviso com **Reenviar** | fica | Server Component assíncrono (`EmailVerificationStatus`) |
| asks for the name, and saves nothing, for an empty name | O nome vazio é pedido, e nada é enviado | candidato a sair | `account/profile/profile-form.spec.tsx`: "asks for an empty name in the field and in the alert, and sends nothing" |
| asks for the name, and saves nothing, for a name of spaces alone | O nome só de espaços passa pelo navegador, e a ação o recusa no campo e no alerta | fica | **o erro do formulário do nome** |
| shows the refusal of the API for a name over 100 characters | O campo para em 100, e a recusa da API volta no campo | candidato a sair | `account/profile/actions.spec.ts`: "shows the refusal of the API on the field"; `profile-form.spec.tsx`: "stops the name at the 100 characters of the API" |
| Segurança has the header and the tabs, marked | A aba Segurança tem o cabeçalho, as abas e o título | candidato a sair | `account/account-tabs.spec.tsx`: "links the three tabs to their pages, only security marked"; o clique, em e2e, `account-profile`: "CA-24 (005-conta-redesign): the tabs of the area of the account", que passou a clicar nas duas abas; e2e, `account-profile`: "without JavaScript: Segurança tells to turn JavaScript on", que ganhou o título |
| Zona de perigo has the header and the tabs, marked | O mesmo, na Zona de perigo | candidato a sair | `account/account-tabs.spec.tsx`: "links the three tabs to their pages, only danger marked"; o clique, em e2e, `account-profile`: "CA-24 (005-conta-redesign): the tabs of the area of the account", que passou a clicar nas duas abas; e2e, `account-profile`: "without JavaScript: Zona de perigo tells to turn JavaScript on", que ganhou o título |
| /account goes to the login without a session, and back | Uma rota fechada vai ao login, que volta a ela | candidato a sair | e2e, `account-profile`: "/account/security goes to the login without a session, and back"; a ida, em `lib/session/route-access.spec.ts`: "sends a closed route to the login, which comes back to it" |
| /account/security goes to the login without a session, and back | A mesma regra. Fica este, e não o de `/account`: `/account` é também o destino padrão do login, e um `next` ignorado passaria | fica | a ida e a volta passam pelo proxy e pelo formulário |
| /account/danger goes to the login without a session, and back | A mesma regra | candidato a sair | As mesmas: a lista do proxy é de rotas públicas, e toda outra é fechada |
| without JavaScript: shows the area, and saves the name | Sem JavaScript, a área aparece e o nome se salva | fica | sem JavaScript; ganhou o email, a data e a ausência do aviso |
| without JavaScript: Segurança tells to turn JavaScript on | Sem JavaScript, a aba tem o cabeçalho, a marca e o aviso | fica | sem JavaScript; ganhou o título |
| without JavaScript: Zona de perigo tells to turn JavaScript on | O mesmo, na Zona de perigo | fica | sem JavaScript; ganhou o título |
| without JavaScript: the tab Profile does not tell to turn JavaScript on | A aba Perfil não pede o JavaScript | candidato a sair | e2e, `account-profile`: "without JavaScript: shows the area, and saves the name", que ganhou a asserção, agora pelo texto exato: o teste retirado procurava parte do texto, que o Playwright não acha num `<noscript>`, e passava também com a quebra |
| on a phone, the tabs scroll sideways and the tab Profile fits | As abas rolam, e a página cabe a 390px | fica | layout |
| the longest name and email are cut with an ellipsis, and do not push the tabs | O nome e o email longos são cortados | fica | layout |
| the tab Profile has no violation, in the light theme | O erro no campo e o toast não têm violação, no tema Claro | fica | acessibilidade |
| the tab Profile has no violation, in the dark theme | O mesmo, no tema Escuro | fica | acessibilidade |

## `account-security.e2e-spec.ts` (18, ficam 12)

| Teste | Regra | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|
| CA-31: changes the password through the web | A troca muda a senha, renova a sessão e manda o email | fica | caminho feliz |
| CA-32: the wrong current password on the web | A senha atual errada aparece no campo e no alerta | fica | **o erro do formulário da senha** |
| CA-33: the sessions in the tab Security | A lista mostra esta sessão e as outras, com o último acesso | fica | Server Component assíncrono |
| CA-34: ends a session through the web | Encerrar uma sessão a tira da lista e avisa | fica | caminho feliz |
| CA-35: ends the other sessions through the web | Encerrar as outras deixa só esta e avisa | fica | caminho feliz |
| a different confirmation does not call the API | A confirmação diferente não chama a API | candidato a sair | `account/password/actions.spec.ts`: "refuses a different confirmation without calling the API" |
| a new password of 11 characters is too short | A senha nova curta para no navegador | candidato a sair | `account/password/change-password-form.spec.tsx`: "stops a new password of 11 characters, without sending it" |
| the empty fields ask to be filled | Os campos vazios são pedidos, sem chamar a API | candidato a sair | `account/password/change-password-form.spec.tsx`: "asks for the empty fields, without sending them"; `actions.spec.ts`: "asks for the empty fields without calling the API" |
| a session without a browser or a system is an unknown device | Sem um dos dois, o nome é "Dispositivo desconhecido" | candidato a sair | `account/sessions/session.spec.ts`: "is an unknown device without a browser" e "… without a system"; o nome no diálogo, no e2e CA-34 |
| a session that ended before the confirmation tells it ended | Uma sessão que já terminou é dita encerrada | candidato a sair | `account/sessions/actions.spec.ts`: "tells a session that already ended as ended" |
| the browser of the session ended goes to the login on its next page | A sessão encerrada termina na API, e o navegador dela vai ao login | candidato a sair | `account/sessions/end-session.api.spec.ts`: "ends a session of another browser of the account"; e2e, `session`: "a session the API ended sends a closed page to the login, and drops the cookie" |
| the user agent of the browser reaches the API | O login manda o `User-Agent` do navegador à API | fica | só o e2e prova que o login do Next o repete; `request-api.spec.ts` prova a função, com os headers trocados |
| on a phone, the sessions are stacked and nothing overflows | As linhas empilham a 390px | fica | layout |
| the widest rows fit, at 1440px and at 390px | A linha mais larga cabe | fica | layout |
| the tab Security has no violation, in the light theme | A aba, os erros e os dois diálogos não têm violação, no tema Claro | fica | acessibilidade |
| the tab Security has no violation, in the dark theme | O mesmo, no tema Escuro | fica | acessibilidade |
| without JavaScript: CA-39 … | A aba aparece inteira sem JavaScript | fica | sem JavaScript |
| without JavaScript: changes the password | A senha muda sem JavaScript | fica | sem JavaScript |
