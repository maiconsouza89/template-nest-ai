# Rodada 01 de 05-web-avatar

## Veredito

- CA-44: atendido
- CA-45: atendido
- CA-46: atendido

## Achados

Nenhum. Conferido no commit `0b7b50ac046e0de4e0752231d2278bf829a4f96e`, com o diff `4c995b8..0b7b50a`.

**Cenários (itens 1 a 3)**

- **CA-44.** `apps/web/test/e2e/avatars.e2e-spec.ts`, "CA-44: …". Põe em Ana uma `photoUrl` sob `/__images/gone/`, espera a resposta 404 desse endereço e afirma "AS" e nenhum `<img>` no avatar da linha de Ana. A espera pelo 404 tira o teste do trivial: ela só passa se o avatar pede a imagem, o que não acontecia antes da task. O teste passa (evidência `CA-44.md`, execução 1). Fora do teste, rodei o web standalone contra a API falsa nas portas 3926/4926, com um script próprio do Playwright: 404 na foto, "AS" e nenhum `<img>` (execução 2, saída 0). A captura está na execução 3.
- **CA-45.** "CA-45: …" afirma primeiro o estado de antes (só iniciais em Ana, Bia e Acme). Depois dos controles, afirma o `<img>` de Ana com o `src` da foto e `naturalWidth > 0`, Bia com "BI" e nenhum `<img>`, e o `<img>` do logo na linha da Acme em `/organizations`. O teste passa (execução 1). Fora do teste, o mesmo script dá `PATCH /__organizations` → 204, a foto de Ana e o logo da Acme carregados com 256 px de largura natural, e Bia com "BI" (execução 2, saída 0). As capturas estão nas execuções 3 e 4.
- **CA-46.** "CA-46: …" confere `alt=""`, `aria-hidden="true"` no avatar, nenhum papel `img` na linha e "Ana Souza" uma vez no snapshot de acessibilidade da primeira célula, sem "AS". Também roda o axe na aba "Membros" com a foto carregada e não encontra violação. O teste passa (execução 1).
  - Fora do teste, a execução 2 saiu com código 1, por um erro na minha checagem e não na página. Eu procurei "Ana Souza" no snapshot da linha inteira, que traz o nome calculado da linha e logo depois o da célula. A árvore mostrada nessa saída é a mesma da execução 3.
  - Corrigida a checagem para cada nome acessível isolado (o da linha e o da primeira célula), a execução 3 dá saída 0: "Ana Souza" aparece uma vez em cada nome, não há "AS" nem papel `img`, e o `outerHTML` do avatar é `<span data-slot="avatar" … aria-hidden="true"><img alt="" … src="…/__images/ana.webp"></span>`. A captura está na execução 4.

**Unidade (itens 4 a 7)**

- **Contrato (4).**
  - `PersonAvatar` e `OrganizationAvatar` recebem `photoUrl` e `logoUrl` como no contrato: opcionais, anuláveis, e a organização vai como objeto `organization`.
  - O HTML do avatar com foto bate com o exemplo, visto no `outerHTML` acima.
  - `GET /__images/<nome>.webp` responde 200 `image/webp`. Decodifiquei a constante base64: um WebP VP8 de 256×256. Outro caminho sob `/__images/` dá 404.
  - `PATCH /__accounts` aceita `photoUrl` (texto ou `null`) e responde 200 com a conta. `PATCH /__organizations` é novo: 204, ou 400 sem organização com o nome.
  - As respostas de membros, organizações, pessoas das tarefas e convites passam a levar a `photoUrl` e o `logoUrl` postos, como mostram os testes novos de `list-members.api.spec.ts` e `list-organizations.api.spec.ts`.
- **Limites (5).**
  - A imagem é um `<img>` do `AvatarImage` do Base UI, sem `next/image`. O `next.config.ts` e `src/components/ui/avatar.tsx` não mudam, e a API falsa não ganha rota de envio.
  - O texto alternativo é vazio.
  - Dos testes que já existiam, só mudaram três coisas, todas sem afirmar menos: o `OrganizationAvatar` passou de `name=` para `organization=` no spec dele, os objetos `ACME`/`GLOBEX` ganharam `logoUrl: null` e foi acrescentado `expect(img).toBeNull()`. Nenhum teste foi removido ou pulado.
  - Não há ação ⚠️ no diff (biblioteca nova, CSP, mudança de formato de campo), o que bate com "Ações ⚠️ previstas: Nenhuma".
- **Convenções (6).**
  - As peças de `src/components/identity/` são o único lugar do avatar.
  - Nas features, só o mapeamento muda: o menu da conta, o cabeçalho da conta, `lib/session/active-organization`, o seletor, o cabeçalho e a lista de organizações. Tarefas, membros e convites já repassam o objeto do `schema.d.ts`, que traz `photoUrl`.
  - O campo Responsável, "Transferir a propriedade" e "Escolha a organização" ficam só com texto, como decidido no gate.
  - Cada item da API falsa ganhou sua linha `(05-web-avatar)` no comentário do topo, e o arquivo continua importando só tipos (o `Buffer` é global).
  - O `lint:arch` passou. O commit é `feat(web): …`, sem `!`.
- **Checks (7)**, rodados por mim na worktree, com `apps/web/.next` apagado e o build forçado. Lint e unitários foram rodados com `turbo --force`, porque a primeira execução tinha sido só replay de cache.
  - `pnpm lint`: 0.
  - `pnpm build`: 0.
  - `pnpm test`: 0 (API 214, web 959).
  - `pnpm test:int`: 0 (103).
  - `E2E_WEB_PORT=3925 E2E_FAKE_API_PORT=4925 pnpm test:e2e`: 0 (API 290, web 425). As portas 3901/4901 estavam ocupadas por outro processo.

## Observações de convenção

- Não conferi o avatar com imagem contra os frames do Figma (passo 5 do plano). O briefing de verificação não pede essa conferência, e os cenários não dependem dela.
- O logo da organização usa `bg-muted` por trás da imagem, para um logo com transparência. É coerente com o fundo das iniciais e fica registrado em comentário no código.
- `AssigneeOption` e `TransferCandidate` herdam de `PersonAccount` e passam a ter `photoUrl?` no tipo, sem uso: as telas deles continuam só com texto, como decidido no gate.
