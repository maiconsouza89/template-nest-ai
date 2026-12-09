from tests.base import CasoCli


class TestListar(CasoCli):
    def test_lista_vazia(self):
        _, saida, _ = self.rodar("listar")
        self.assertIn("Nenhuma tarefa.", saida)

    def test_lista_pendentes_e_concluidas(self):
        self.rodar("adicionar", "Comprar pão")
        self.rodar("adicionar", "Pagar a luz")
        self.rodar("concluir", "1")
        _, saida, _ = self.rodar("listar")
        self.assertIn("[x] 1 Comprar pão", saida)
        self.assertIn("[ ] 2 Pagar a luz", saida)
