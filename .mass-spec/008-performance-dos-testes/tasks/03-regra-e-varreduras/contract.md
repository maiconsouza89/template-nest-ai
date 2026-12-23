# Contrato de 03-regra-e-varreduras

## Expõe

### A regra das camadas do web, em `docs/web/reference/testes.md`

As tasks de limpeza a aplicam como está escrita.

```
Fica no e2e:
- o caminho feliz de cada ação;
- um erro por formulário, que prova que a mensagem chega ao campo ou ao alerta;
- foco e teclado, layout, acessibilidade, funcionamento sem JavaScript;
- o que um Server Component assíncrono mostra.

Vai para o Vitest:
- as outras mensagens de erro da API e as outras validações;
- os redirecionamentos e os avisos que a Server Action decide.
```

### Dono de cada varredura do axe

Cada página, com os seus estados, é conferida por um arquivo só. A tabela completa fica em `evidence/` da task; uma limpeza não tira a linha de que o seu arquivo é dono.

```
| Página | Estado | Tema | Largura | Arquivo dono |
|---|---|---|---|---|
| /account | com foto | escuro | 390 | upload-a11y.e2e-spec.ts |
```

## Consome

- `02-login-e-workers`, Entrar pelo atalho.
