# S3 · Autenticação enxuta

- **Depende de:** S2
- **Decisões:** Q3, Q8, e Q2 e Q7 nos arquivos tocados
- **Escopo do commit:** `auth`, e `users` no que sair de lá

## Objetivo

Continuam as seis funcionalidades: cadastro, login, refresh, logout, verificação de email e redefinição de senha. O que muda é o código nosso em volta do `@nestjs/authentication`, que passa a ter só o que o pacote pede:
- os stores implementam o contrato do pacote e nada mais;
- a limpeza do que expirou sai do caminho das requisições e vai para um job agendado.

## Escopo

**Sai do login (Q2)**
- O rehash no login, com a corrida contra uma redefinição de senha (`needsRehash`, `replacePasswordHash` e a segunda verificação de credenciais). Saem também `UsersService.replacePasswordHash`, `UsersRepository.replacePasswordHash` e os testes deles.

**Sai dos tokens de email (Q2)**
- De `DrizzleEmailTokenStore`: `maxPending`, `keepBounded` e `countPendingEmailTokens`. Ficam os três métodos do contrato `EmailTokenStore`: `saveEmailToken`, `consumeEmailToken` e `deleteUserEmailTokens`.
- De `MailPasswordResetHandler`: o limite `MAX_PENDING_PASSWORD_RESETS`, o `emailTokenId()` (que reimplementa o hash interno do pacote) e o logger. O `send()` só manda o email.
- Das tabelas, o índice que existia só para a limpeza no save. O que o job usar fica.

**Sai dos refresh tokens (Q2)**
- De `DrizzleRefreshTokenStore`: o `deleteExpired` dentro do `saveRefreshToken`.

**Entra: job de limpeza (Q8)**
- `@nestjs/schedule` com `ScheduleModule.forRoot()` no `AppModule`.
- Um provider em `src/auth/`, por exemplo `expired-tokens.job.ts`, com um método `@Cron(CronExpression.EVERY_HOUR)` que chama um `deleteExpired(now)` em cada store:
  - `refresh_tokens` cuja família expirou;
  - `revoked_refresh_token_families` expiradas;
  - `email_tokens` expirados.
- As queries ficam nos stores (`*.store.ts`), que é onde a regra de arquitetura permite o Drizzle. O job só orquestra.

**Simplifica (Q2)**
- `auth.schemas.ts`: a senha nova vira `z.string().min(12).max(128)`. Saem a contagem por code point e o limite de bytes depois do NFKC.
- `formatHours` e os comentários longos dos handlers (Q7).

**Fora do escopo**
- O `@RateLimited` das rotas de autenticação, que vira `@Throttle` na S4.
- As durações dos tokens, que viram constantes em `auth.config.ts` na S4.

## Orientações

- **Contrato do pacote:** a suíte de contrato de `@nestjs/authentication` que os testes dos stores já rodam é a referência do que cada método precisa fazer. Ela tem que continuar passando sem mudança.
- **`@nestjs/schedule`:** antes de instalar, consulte o Context7 para ver a versão estável atual e se ela é compatível com o Nest 12, e leia o capítulo de task scheduling da doc oficial (pelo índice https://docs.nestjs.com/llms.txt). Instale com versão exata se for pré-1.0.
- **Várias instâncias:** a skill `nestjs-production` avisa que *"every instance runs every `@Cron()`"*. Aqui isso não é problema: o `DELETE … WHERE expires_at < $1` é idempotente, e o pior caso é uma instância apagar zero linhas. Registre isso em uma linha na doc de referência, sem lock.
- **Erros no job:** confira na doc ou no código do `@nestjs/schedule` se uma exceção num `@Cron` é logada pelo próprio pacote. Se for, não envolva o job num try/catch que só loga (item 31 de `structure.md`: *"Don't catch just to log and rethrow"*).
- **Relógio:** o job recebe `now` do próprio processo (`new Date()`) e passa para os stores, igual ao pacote faz no save. As colunas são `timestamptz`.
- **Abuso de redefinição de senha:** sem o limite de links pendentes, quem tenta enviar muitos emails para uma conta é barrado pelo rate limit da rota, que conta por IP. Registre essa limitação na doc de referência (Q2): vários IPs ainda conseguem mandar vários emails para a mesma conta.
- **Hash com custo menor:** sem o rehash, uma mudança futura no custo do `PasswordHasher` vale só para senhas novas ou redefinidas. Registre isso em uma linha na doc de referência.

## Critérios de aceite

- [x] `AuthService.login` só confere as credenciais (`PasswordHasher.verify` com o hash fictício quando o usuário não existe) e emite os tokens. Não há `needsRehash` no código.
- [x] Cada store tem só os métodos do contrato do pacote mais `deleteExpired(now)`. Nenhum store apaga linhas dentro de um save, salvo o `saveEmailToken`, que apaga os tokens vencidos porque a suíte de contrato do pacote exige.
- [x] `password-reset.handler.ts` não calcula hash de token nem conta links pendentes.
- [x] O job roda a cada hora e apaga das três tabelas só as linhas expiradas. Um teste int insere linhas expiradas e válidas, chama o método do job e confere que só as expiradas saíram.
- [x] A suíte de contrato do `@nestjs/authentication` passa para os dois stores.
- [x] Os e2e de cadastro, login, refresh, logout, verificação de email e redefinição de senha passam sem mudança de contrato.
- [x] O app sobe com `NODE_ENV=production` (o pacote recusa subir sem stores registrados).

## Documentação

- **Glossário:**
  - "Store" é reescrito: guarda o estado do pacote e nada mais.
  - Entra "Job de limpeza": tarefa agendada que apaga os tokens expirados.
- **Referência:**
  - `autenticacao.md`, com o refresh token, o job e a nota sobre o custo do hash;
  - `verificacao-de-email.md`;
  - `redefinicao-de-senha.md`, com a nota sobre o abuso de emails.
- **Uma migration** (`npm run db:generate`) se algum índice sair. Veja `docs/how-to/criar-migration.md`.
- **ADR:** nenhum. Adicionar o `@nestjs/schedule` é fácil de reverter.
