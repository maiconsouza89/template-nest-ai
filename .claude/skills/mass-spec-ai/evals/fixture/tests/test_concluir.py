from tests.base import CasoCli


class TestConcluir(CasoCli):
    def test_conclui_tarefa_existente(self):
        self.rodar("adicionar", "Comprar pão")
        codigo, saida, _ = self.rodar("concluir", "1")
        self.assertEqual(codigo, 0)
        self.assertIn("Tarefa 1 concluída.", saida)

    def test_tarefa_inexistente_falha(self):
        codigo, _, erro = self.rodar("concluir", "9")
        self.assertEqual(codigo, 1)
        self.assertIn("não existe", erro)
