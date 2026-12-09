"""Leitura e escrita do arquivo de tarefas."""
import json
import os

PADRAO = os.path.expanduser("~/.tarefas.json")


def carregar(caminho):
    if not os.path.exists(caminho):
        return []
    with open(caminho, encoding="utf-8") as arquivo:
        return json.load(arquivo)


def salvar(caminho, tarefas):
    with open(caminho, "w", encoding="utf-8") as arquivo:
        json.dump(tarefas, arquivo, ensure_ascii=False, indent=2)


def proximo_id(tarefas):
    return max((t["id"] for t in tarefas), default=0) + 1
