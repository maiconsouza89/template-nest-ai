# Promover um usuário a administrador

Como dar o papel `admin` a uma conta, em desenvolvimento e em produção. É assim que se cria o primeiro administrador de um ambiente.

Antes de começar, a conta precisa existir: o comando não cria usuário.

## Em desenvolvimento

1. Compile a aplicação. O comando roda o código de `dist/`:

   ```bash
   pnpm build
   ```

2. Rode o comando com o email da conta:

   ```bash
   pnpm users:promote ana@example.com
   ```

   ```
   ana@example.com is now an admin.
   ```

   Maiúsculas e minúsculas no email não importam.

O comando usa o banco de `DATABASE_URL`, do shell ou do `apps/api/.env`.

## Em produção

A imagem de produção não tem o pnpm. Rode o arquivo compilado direto, no mesmo ambiente da aplicação (as mesmas variáveis, a mesma imagem):

```bash
node dist/users/users.cli.js ana@example.com
```

A imagem de produção não precisa de dependências de desenvolvimento para isso.

## Se o comando falhar

O comando termina com código 1 em qualquer falha.

| Saída | O que fazer |
|---|---|
| `Usage: ...` | Passe exatamente um email, logo depois do nome do script ou do arquivo. |
| `UserNotFoundError: User not found.` | Confira o email. A conta precisa ser criada antes. |
| `Config validation error: ...` | Corrija as variáveis de ambiente listadas. |
| Outro erro, com stack trace | Leia a mensagem: em geral, o banco está inacessível. |
| `Cannot find module .../dist/users/users.cli.js` | Rode `pnpm build`. |

O comando não confere se o email da conta foi verificado: confirme que a conta é de quem você pretende promover, porque qualquer pessoa pode ter se cadastrado com o email de outra. Os detalhes do comando estão em [Usuários](../reference/usuarios.md#comando-userspromote).
