# Plano de 02-atrasadas

## Desenho

- `tarefas/prazos.py` (novo): `hoje()` e `esta_atrasada(tarefa, hoje)`.
- `tarefas/cli.py`: `cmd_atrasadas`, a entrada em `COMANDOS` e o subparser, cada um no fim do seu bloco (ponto de conflito com `01-prazo`).
- `tests/test_atrasadas.py` (novo): os cenários, com as tarefas gravadas à mão no formato do contrato de `01-prazo`.
- `tests/test_prazos.py` (novo): os casos de `esta_atrasada`.
- `README.md`: a linha do comando, no fim da seção Comandos.

## Passos

1. `tests/test_atrasadas.py`: `test_ca_03_lista_so_as_atrasadas`, com `hoje` substituído por 2030-01-20 e as quatro tarefas do cenário gravadas no arquivo temporário. Falha: o comando não existe.
2. No mesmo arquivo: `test_ca_04_avisa_quando_nao_ha_atrasadas`. Falha pelo mesmo motivo.
3. `tests/test_prazos.py`: prazo anterior a hoje, igual a hoje, tarefa concluída, tarefa sem o campo.
4. `tarefas/prazos.py`, até os unitários passarem.
5. `cmd_atrasadas` em `tarefas/cli.py`, até os dois testes de cenário passarem.
6. A linha no `README.md`.

## Convenções

- Um arquivo `tests/test_<comando>.py` por comando; os testes chamam `cli.main` com `--arquivo` temporário, pela classe `CasoCli` (`AGENTS.md`, Estrutura e Convenções; `tests/base.py`).
- Resultado na saída padrão; erro na saída de erro com código 1 (`AGENTS.md`, Convenções).
- Mensagens ao usuário em português (`AGENTS.md`, Convenções).
- Comando novo entra no `README.md`, na seção Comandos (`AGENTS.md`, Convenções).

## Ações ⚠️ previstas

Nenhuma.
