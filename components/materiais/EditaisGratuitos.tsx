import Link from "next/link";
import type { Produto } from "@/lib/data";
import { totalDosEditais } from "@/lib/editais";

// A faixa dos editais verticalizados gratuitos na página de Materiais: só o total e o caminho para /editais, onde eles
// ficam com busca e filtros (pedido de 22/12/2026: a grade com um cartão por concurso crescia a cada edital novo).
export default function EditaisGratuitos({ produtos }: { produtos: Produto[] | null }) {
  if (!produtos?.length) return null;
  return (
    <section id="editais-verticalizados" className="scroll-mt-24 bg-superficie py-[clamp(40px,5vw,64px)]">
      <div className="conteiner">
        <Link
          href="/editais"
          className="group flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-[20px] border border-linha bg-nevoa-clara p-[clamp(22px,3vw,36px)] shadow-cartao transition-[border-color,transform] duration-200 hover:-translate-y-[2px] hover:border-azul/40"
        >
          <div className="max-w-[640px]">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-azul-forte">Gratuito</span>
            <h2 className="mt-1.5 font-display text-[clamp(1.6rem,2.8vw,2.2rem)] font-extrabold tracking-[-0.035em] text-tinta">Editais verticalizados</h2>
            <p className="mt-2 text-[15.5px] leading-[1.55] text-ardosia [text-wrap:pretty]">
              O conteúdo programático do edital organizado por disciplina, para você acompanhar o que já estudou.
            </p>
            <p className="mt-3 text-sm font-semibold text-tinta">{totalDosEditais(produtos)}</p>
          </div>
          <span className="btn-q h-12 bg-azul px-6 text-[15px] text-white group-hover:bg-marinho-600">Ver editais →</span>
        </Link>
      </div>
    </section>
  );
}
