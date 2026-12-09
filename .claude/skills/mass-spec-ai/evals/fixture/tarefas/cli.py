"""Comandos da lista de tarefas."""
import argparse
import sys

from tarefas import store


def cmd_adicionar(args, tarefas):
    tarefa = {"id": store.proximo_id(tarefas), "titulo": args.titulo, "concluida": False}
    tarefas.append(tarefa)
    store.salvar(args.arquivo, tarefas)
    print(f"Tarefa {tarefa['id']} criada: {tarefa['titulo']}")
    return 0


def cmd_listar(args, tarefas):
    if not tarefas:
        print("Nenhuma tarefa.")
        return 0
    for tarefa in tarefas:
        marca = "x" if tarefa["concluida"] else " "
        print(f"[{marca}] {tarefa['id']} {tarefa['titulo']}")
    return 0


def cmd_concluir(args, tarefas):
    for tarefa in tarefas:
        if tarefa["id"] == args.id:
            tarefa["concluida"] = True
            store.salvar(args.arquivo, tarefas)
            print(f"Tarefa {args.id} concluída.")
            return 0
    print(f"Tarefa {args.id} não existe.", file=sys.stderr)
    return 1


COMANDOS = {"adicionar": cmd_adicionar, "listar": cmd_listar, "concluir": cmd_concluir}


def main(argv):
    parser = argparse.ArgumentParser(prog="tarefas")
    parser.add_argument("--arquivo", default=store.PADRAO)
    sub = parser.add_subparsers(dest="comando", required=True)
    sub.add_parser("adicionar").add_argument("titulo")
    sub.add_parser("listar")
    sub.add_parser("concluir").add_argument("id", type=int)
    args = parser.parse_args(argv)
    return COMANDOS[args.comando](args, store.carregar(args.arquivo))
