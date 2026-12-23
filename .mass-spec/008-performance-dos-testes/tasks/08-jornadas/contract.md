# Contrato de 08-jornadas

## Expõe

### Comando `pnpm test:journey`

Roda da raiz, precisa de Docker e do navegador do Playwright. Constrói os dois apps, sobe os containers das jornadas, roda as três e remove tudo no fim.

```console
$ pnpm test:journey
Running 3 tests using 1 worker
  3 passed
```

### Job `Test (journey)`

```
Test (journey)
```

## Consome

- `01-shards`, Jobs do e2e no CI: o job novo entra ao lado deles e no que `CI passed` exige.
