# 08-web-perfil: a área da conta e a aba Perfil

## Entrega

`/account` vira a área da conta: o cabeçalho com o avatar, o nome e o email, as abas Perfil, Segurança e Zona de perigo, e a aba Perfil, em que a conta salva o nome, vê o email e a data de criação, e o selo de email não verificado e o badge de administrador do sistema, quando valem. As abas Segurança e Zona de perigo existem com o cabeçalho, e o conteúdo delas vem nas tasks seguintes.

## Cenários

- CA-24: As abas da área da conta
- CA-25: Salvar o nome no Perfil
- CA-26: A conta sem nome
- CA-28: O papel no sistema no Perfil

## Dependências

- `07-web-pessoas`, por `merge`: o avatar e as linhas da pessoa, e a saudação do Início, que o CA-25 confere.

## Limites da task

- A área é uma rota bloqueante, no molde da área da organização (`spec.md`, Área da conta no web; `.mass-spec/context.md`, Convenções, `apps/web`).
- O alerta "Confirme seu email" com **Reenviar** e os avisos "Email confirmado" e "Você entrou na `<organização>`" continuam funcionando na aba Perfil, com os e2e de hoje passando.
- O aviso "Perfil salvo" fica em `src/lib/navigation.ts`, no grupo da página de destino.
- As abas Segurança e Zona de perigo ficam só com o cabeçalho e as abas; o conteúdo é da `09-web-seguranca` e da `10-web-zona-de-perigo`.
