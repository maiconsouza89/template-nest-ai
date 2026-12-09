# Por que a sessão fica no banco da API

O login do navegador é uma sessão que a API guarda no PostgreSQL. O web não guarda nada além do token dela, num cookie, e o repassa a cada chamada. Este documento discute por que o template chegou aqui, o que a escolha compra e o que ela custa. A decisão está registrada no [ADR 0023](../../adr/0023-guardar-a-sessao-do-navegador-no-banco-da-api.md), e a análise, na [issue 76](https://github.com/maiconsouza89/template-nest-ai/issues/76).

## O desenho de antes

A API nasceu para clientes que não são navegadores, e por isso autenticava com um JWT de 15 minutos e um refresh token de uso único. Quando o web virou o único cliente, ele passou a guardar esses dois tokens num cookie criptografado. Cada requisito trouxe uma peça:

- o access token vencia em 15 minutos, então o web precisava renová-lo;
- uma página do Next não grava cookie, então a renovação passava por um redirecionamento;
- abas e prefetches trocavam o mesmo refresh token ao mesmo tempo, e a API revogava a família, então o web fazia uma troca por vez, em memória;
- essa fila só valia dentro de uma instância, então o load balancer precisava de sticky session.

Eram cerca de 680 linhas no web. Nenhuma delas tinha erro: o custo vinha do modelo, e não do código.

## O que o JWT não pagava

O ganho clássico de um JWT é não consultar o banco a cada requisição. Aqui ele não existia: a API já lia o usuário e o papel do banco em toda chamada, para que uma mudança de papel valesse na hora. O template pagava a consulta de uma sessão no banco e, além dela, carregava um access token que não se revogava: depois do logout ou de uma troca de senha, ele ainda valia por até 15 minutos.

## O desenho de agora

A skill oficial do Nest indica, para sessões de navegador, o `SessionCookieProvider` do `@nestjs/authentication`. É o que a API usa: um token opaco num cookie, uma linha na tabela `sessions`, e a expiração decidida no servidor.

- **Revogar é apagar a linha.** O logout e a redefinição de senha valem na requisição seguinte, em todos os aparelhos.
- **O cookie não muda depois do login.** A expiração por inatividade avança no banco, no máximo uma escrita por minuto. Sem nada a regravar, somem a renovação, a fila de trocas e o sticky session: qualquer instância do web atende qualquer requisição.
- **O web não tem segredo.** O token é opaco e a API só guarda o SHA-256 dele. Criptografá-lo no cookie não protegeria nada: quem tem o cookie, criptografado ou não, usa a sessão.

## O que custa

**Uma leitura a mais por requisição.** A API lê a sessão e depois o usuário. O pacote permite trazer o usuário na mesma consulta, num JOIN; o template ainda não faz isso.

**Um uso que a documentação do Nest não cobre.** O `SessionCookieProvider` só lê cookie, e espera falar com um navegador. Aqui quem fala é o servidor do web: ele guarda o valor do `Set-Cookie` do login e o reenvia no header `Cookie`. Funciona porque o `fetch` do servidor não manda `Origin` nem `Sec-Fetch-Site`, e a API só recusa escritas de outro site quando um deles aparece. Se algo no caminho passar a mandá-los, a API responde 403. Os testes guardam essa regra dos dois lados: o e2e da API confere o 403, e a API falsa dos testes do web o imita.

**Sessões mais longas que o OWASP sugere.** O template usa os padrões do pacote: 1 dia sem uso e 7 dias no máximo. O OWASP sugere de 15 a 30 minutos de inatividade para aplicações de baixo risco. Um projeto derivado ajusta os prazos ao risco dele, nas constantes de `apps/api/src/config/auth.config.ts`.

## Quando deixa de valer

Um cliente que não é navegador, como um app mobile, não guarda cookies com facilidade. Para ele, o pacote tem o `TokenService`, com JWT e refresh rotativo, e o `ApiKeyProvider`, para scripts e parceiros. O template não os traz até existir esse cliente; a sessão do navegador continua sendo a do banco.
