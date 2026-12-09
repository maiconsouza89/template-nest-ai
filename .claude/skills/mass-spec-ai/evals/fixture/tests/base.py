import contextlib
import io
import os
import tempfile
import unittest

from tarefas import cli


class CasoCli(unittest.TestCase):
    def setUp(self):
        pasta = tempfile.TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.arquivo = os.path.join(pasta.name, "tarefas.json")

    def rodar(self, *argv):
        saida, erro = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(saida), contextlib.redirect_stderr(erro):
            codigo = cli.main(["--arquivo", self.arquivo, *argv])
        return codigo, saida.getvalue(), erro.getvalue()
