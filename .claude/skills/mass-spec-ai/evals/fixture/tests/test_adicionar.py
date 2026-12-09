from tests.base import CasoCli


class TestAdicionar(CasoCli):
    def test_cria_tarefa_com_id_sequencial(self):
        self.rodar("adicionar", "Comprar pão")
        codigo, saida, _ = self.rodar("adicionar", "Pagar a luz")
        self.assertEqual(codigo, 0)
        self.assertIn("Tarefa 2 criada", saida)
