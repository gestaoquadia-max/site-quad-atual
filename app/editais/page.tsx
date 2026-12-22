import { metadadosDaPagina } from "@/lib/seo";
import { listarMateriaisGratuitos } from "@/lib/vitrine";
import CatalogoDeEditais from "@/components/editais/CatalogoDeEditais";
import PaginaEmEspera from "@/components/PaginaEmEspera";

// Igual a SEGUNDOS_DE_CACHE (lib/vitrine.ts); o Next exige um número escrito aqui. Edital novo no Painel entra sozinho.
export const revalidate = 60;

export const metadata = metadadosDaPagina({
  titulo: "Editais verticalizados gratuitos",
  descricao: "Editais verticalizados gratuitos de Polícia Civil, Polícia Militar, Bombeiros e concursos federais: o conteúdo programático organizado por disciplina, em PDF.",
  caminho: "/editais",
});

// Os editais verticalizados gratuitos (lib/editais.ts), na página própria desde 22/12/2026.
export default async function PaginaDosEditais() {
  const editais = await listarMateriaisGratuitos();
  return (
    <PaginaEmEspera area="materiais" titulo="Editais verticalizados">
      <CatalogoDeEditais produtos={editais ?? []} />
    </PaginaEmEspera>
  );
}
