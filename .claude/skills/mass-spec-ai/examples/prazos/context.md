# Contexto do repositório (trecho)

Só a seção Convenções, como ela fica depois da fase `plan` da primeira onda. O arquivo real, `.mass-spec/context.md`, tem também Descoberta, Checks, Passos de qualidade e Lições.

## Convenções

### `tarefas` (o pacote e os testes)

- Um arquivo `tests/test_<comando>.py` por comando; os testes chamam `cli.main` com `--arquivo` temporário, pela classe `CasoCli` (`AGENTS.md`, Estrutura e Convenções; `tests/base.py`).
- Resultado na saída padrão; erro na saída de erro com código de saída 1 (`AGENTS.md`, Convenções).
- Mensagens ao usuário em português (`AGENTS.md`, Convenções).
- Comando novo entra no `README.md`, na seção Comandos (`AGENTS.md`, Convenções).
- Só a biblioteca padrão do Python (`AGENTS.md`).
- Commits em Conventional Commits, em inglês (`AGENTS.md`, Convenções).
