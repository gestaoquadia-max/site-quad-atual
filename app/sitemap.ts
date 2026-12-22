import type { MetadataRoute } from "next";
import { URL_DO_SITE } from "@/lib/seo";
import { listarEventos, listarExcursoes, listarMateriais, listarMateriaisGratuitos, listarProdutosDaLoja, listarTurmas } from "@/lib/vitrine";

const PAGINAS_FIXAS = ["/", "/turmas", "/produtos", "/editais", "/simulados", "/eventos", "/mentorias", "/loja", "/professores", "/sobre", "/contato", "/termos", "/privacidade", "/excluir-conta", "/acessibilidade", "/entrar", "/cadastro"];

// Igual a SEGUNDOS_DE_CACHE (lib/vitrine.ts): turmas e eventos novos entram sem precisar publicar o site de novo.
export const revalidate = 60;

// Lista das páginas públicas para os buscadores. As de detalhe seguem o mesmo filtro das próprias páginas
// (sem `detalhe`, a página responde 404). Turmas, eventos, materiais e produtos da loja vêm da vitrine da API; se ela não responder, ficam de fora.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [turmas, eventos, materiais, gratuitos, loja, excursoes] = await Promise.all([
    listarTurmas(),
    listarEventos(),
    listarMateriais(),
    listarMateriaisGratuitos(),
    listarProdutosDaLoja(),
    listarExcursoes(),
  ]);
  const caminhos = [
    ...PAGINAS_FIXAS,
    ...(turmas ?? []).map((t) => `/turmas/${t.slug}`),
    ...[...(materiais ?? []), ...(gratuitos ?? [])].map((p) => `/produtos/${p.slug}`),
    ...(eventos ?? []).map((e) => `/eventos/${e.slug}`),
    ...(excursoes ?? []).flatMap((v) => v.opcoes.map((o) => `/excursoes/${o.slug}`)),
    ...(loja ?? []).map((p) => `/loja/${p.id}`),
  ];
  return caminhos.map((caminho) => ({ url: `${URL_DO_SITE}${caminho === "/" ? "" : caminho}` }));
}
