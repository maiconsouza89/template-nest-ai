# Contrato de 08-web-perfil

## Expõe

### As rotas da área

```
/account            Perfil
/account/security   Segurança: cabeçalho e abas; a página é preenchida pela `09-web-seguranca`
/account/danger     Zona de perigo: cabeçalho e abas; a página é preenchida pela `10-web-zona-de-perigo`
```

O layout de `src/app/(app)/account/` lê a conta uma vez por requisição e monta o cabeçalho e as abas; cada página só compõe o conteúdo da aba. Os nomes das abas e os caminhos com aviso ficam em `src/lib/navigation.ts`, como os da área da organização.

### O aviso de uma aba

```
/account?notice=profile-saved           "Perfil salvo"
```

As tasks seguintes acrescentam os avisos delas ao mesmo grupo (`/account/security?notice=…`).

### O aviso "sem JavaScript"

```
"Para gerenciar a conta, ligue o JavaScript do navegador."
```

Um componente da raiz da feature `account`, que as abas com diálogo usam.

## Consome

- `07-web-pessoas`: o avatar de duas letras e as linhas da pessoa.
