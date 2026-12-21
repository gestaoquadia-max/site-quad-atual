import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import VerItem from "@/components/VerItem";
import { parsePreco } from "@/lib/format";
import { metadadosDaPagina } from "@/lib/seo";
import { buscarMaterial, listarMateriais, listarMateriaisGratuitos } from "@/lib/vitrine";
import CapaDoLivro, { ArteDoMaterial, CORES_DA_CAPA } from "@/components/CapaDoLivro";
import CompraDoMaterial from "@/components/materiais/CompraDoMaterial";
import { ehKit } from "@/lib/materiais";
import PaginaEmEspera from "@/components/PaginaEmEspera";
import Onda from "@/components/home/Onda";
import PrazoDeVenda from "@/components/PrazoDeVenda";
import { LinkParaADescricao, SobreOProduto } from "@/components/TextoDoProduto";

// Igual a SEGUNDOS_DE_CACHE (lib/vitrine.ts). Material que entrar na vitrine depois do build é gerado na primeira visita.
export const revalidate = 60;

export async function generateStaticParams() {
  const [materiais, gratuitos] = await Promise.all([listarMateriais(), listarMateriaisGratuitos()]);
  return [...(materiais ?? []), ...(gratuitos ?? [])].map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const produto = await buscarMaterial(slug);
  if (!produto) return {};
  return metadadosDaPagina({ titulo: produto.nome, descricao: produto.detalhe?.lead || produto.desc, caminho: `/produtos/${produto.slug}` });
}

export default async function ProdutoDetalhe({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const produto = await buscarMaterial(slug);
  if (!produto || !produto.detalhe) notFound();
  // Material renomeado: o id continua o mesmo, então leva ao endereço com o nome atual.
  if (produto.slug !== slug) redirect(`/produtos/${produto.slug}`);
  const kit = ehKit(produto);
  // A cor da capa segue a posição do material no catálogo, como nos cartões.
  const indice = Math.max(0, ((await listarMateriais()) ?? []).findIndex((p) => p.slug === produto.slug));
  // "Apostila · Impresso" → "Impresso".
  const resumo = produto.tag.split(" · ")[1];

  return (
    <PaginaEmEspera area="materiais" titulo="Materiais de estudo">
      <VerItem item={{ item_id: produto.slug, item_name: produto.nome, item_category: "Material", price: parsePreco(produto.preco) ?? undefined }} />
      <section className="relative overflow-hidden bg-marinho-950 fundo-escuro-da-onda pb-[clamp(56px,7vw,88px)] pt-[clamp(32px,5vw,56px)] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_20%_40%,rgba(0,107,255,0.24),transparent_70%)]" />
        <div className="relative mx-auto max-w-[1200px] px-[clamp(20px,4vw,32px)]">
          <nav aria-label="Trilha" className="mb-[clamp(24px,4vw,40px)] flex flex-wrap gap-2 text-[13px] text-prata-escura">
            <Link href="/" className="text-prata hover:text-white">
              Início
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/produtos" className="text-prata hover:text-white">
              Materiais
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-white">
              {produto.nome}
            </span>
          </nav>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-center gap-[clamp(32px,5vw,64px)]">
            {/* A arte cadastrada, quando houver (inteira, quadrada); sem ela, a capa desenhada. */}
            {produto.imagem ? (
              <ArteDoMaterial
                imagem={produto.imagem}
                titulo={produto.nome}
                tamanhos="(min-width: 1024px) 520px, 100vw"
                prioridade
                className="mx-auto aspect-square w-full max-w-[520px] rounded-[22px] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]"
              />
            ) : (
              <div className="relative flex justify-center py-6">
                <div aria-hidden="true" className="absolute bottom-2 left-[22%] right-[22%] h-6 rounded-full bg-black/60 blur-[14px]" />
                <div className="relative w-[min(340px,70%)]">
                  <CapaDoLivro titulo={produto.nome} cor={CORES_DA_CAPA[indice % CORES_DA_CAPA.length]} tamanhoDoTitulo={30} />
                </div>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-azul-ceu">{kit ? "Kit de materiais" : "Material de estudo"}</div>
              <h1 className="mb-4 mt-3 font-display text-[clamp(2.2rem,4.6vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">{produto.nome}</h1>
              {/* Abaixo do título, só o link: o texto inteiro fica em "Sobre o material", no corpo. */}
              {produto.desc && <div><LinkParaADescricao className="text-[16px] text-azul-ceu hover:text-white" /></div>}
              {resumo && <p className="mt-2 text-sm text-prata">{resumo}</p>}
              {!produto.esgotado && <PrazoDeVenda vendaAte={produto.vendaAte} rotulo="Vendas" className="mt-3 text-[15px] text-[#DCE4EF]" />}
              <CompraDoMaterial produto={produto} />
            </div>
          </div>
        </div>
      </section>
      <Onda para="claro" />

      {produto.desc && (
        <section className="py-[clamp(56px,7vw,88px)]">
          <div className="mx-auto max-w-[1200px] px-[clamp(20px,4vw,32px)]">
            <SobreOProduto rotulo="Sobre o material" titulo="O que você vai receber" texto={produto.desc} />
          </div>
        </section>
      )}

      {/* Bloco claro entre o topo escuro e o rodapé (que tem quase a mesma cor): convite para os outros materiais. */}
      <section className="bg-nevoa-clara py-[clamp(56px,7vw,96px)]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-end justify-between gap-6 px-[clamp(20px,4vw,32px)]">
          <div className="max-w-[640px]">
            <h2 className="titulo-secao mb-3">Monte o seu material de estudo</h2>
            <p className="text-[17px] leading-[1.6] text-ardosia">Apostilas e kits feitos para a banca, com retirada gratuita no Quad.</p>
          </div>
          <Link href="/produtos" className="btn-q btn-q-azul h-[54px] px-7 text-base">
            Ver todos os materiais
          </Link>
        </div>
      </section>
    </PaginaEmEspera>
  );
}
