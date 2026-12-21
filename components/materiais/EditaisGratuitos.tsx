import Link from "next/link";
import type { Produto } from "@/lib/data";

// Os editais verticalizados gratuitos (cadastrados no Painel em 21/12/2026), na página de Materiais. No Painel o
// material digital não tem variação, então cada cargo é um material, com o nome "EDITAL VERTICALIZADO PCBA 2026 · DELEGADO";
// aqui eles se juntam por concurso (o que vem antes do " · ") e cada cargo leva à página dele, onde o pedido sai por R$ 0.
type Concurso = { titulo: string; orgao: string | null; cargos: { cargo: string; slug: string; aVenda: boolean }[] };

const PREFIXO = /^edital verticalizado\s+/i;

function porConcurso(produtos: Produto[]): Concurso[] {
  const grupos = new Map<string, Concurso>();
  for (const p of produtos) {
    const [antes, depois] = p.nome.split(" · ");
    const titulo = antes.replace(PREFIXO, "").trim() || p.nome;
    // "Edital verticalizado gratuito — Polícia Civil da Bahia, EDITAL SAEB Nº 02/2026. Cargo: …" → "Polícia Civil da Bahia".
    const orgao = p.desc.match(/—\s*([^,]+),/)?.[1]?.trim() ?? null;
    const oferta = p.ofertas?.digital;
    const grupo = grupos.get(titulo) ?? { titulo, orgao, cargos: [] };
    grupo.cargos.push({ cargo: depois?.trim() || "Edital completo", slug: p.slug, aVenda: !!oferta && !oferta.esgotado && !oferta.indisponivel });
    grupos.set(titulo, grupo);
  }
  return [...grupos.values()].map((g) => ({ ...g, cargos: g.cargos.sort((a, b) => a.cargo.localeCompare(b.cargo, "pt-BR")) }));
}

export default function EditaisGratuitos({ produtos }: { produtos: Produto[] | null }) {
  if (!produtos?.length) return null;
  const concursos = porConcurso(produtos);
  return (
    <section id="editais-verticalizados" className="scroll-mt-24 bg-superficie py-[clamp(56px,7vw,96px)]">
      <div className="conteiner">
        <div className="mb-[clamp(24px,3vw,36px)] flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-azul-forte">Gratuito</span>
            <h2 className="mt-1.5 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-extrabold tracking-[-0.035em]">Editais verticalizados</h2>
            <p className="mt-2 max-w-[640px] text-[15.5px] leading-[1.55] text-ardosia [text-wrap:pretty]">
              O conteúdo programático do edital organizado por disciplina, para você acompanhar o que já estudou. Escolha o cargo, confirme o
              pedido sem pagamento e baixe o PDF em Minhas compras.
            </p>
          </div>
          <span className="text-sm text-ardosia">
            {concursos.length === 1 ? "1 concurso" : `${concursos.length} concursos`} · {produtos.length === 1 ? "1 cargo" : `${produtos.length} cargos`}
          </span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-[clamp(14px,1.4vw,20px)]">
          {concursos.map((c) => (
            <article key={c.titulo} className="flex flex-col gap-4 rounded-2xl border border-linha bg-nevoa-clara p-5 shadow-[0_1px_2px_rgba(16,27,45,0.04)]">
              <div>
                <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-tinta">{c.titulo}</h3>
                {c.orgao && <p className="mt-0.5 text-[13.5px] text-ardosia">{c.orgao}</p>}
              </div>
              <ul className="flex flex-wrap gap-2">
                {c.cargos.map((cargo) => (
                  <li key={cargo.slug}>
                    <Link
                      href={`/produtos/${cargo.slug}`}
                      className={`inline-flex min-h-[38px] items-center rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors ${
                        cargo.aVenda ? "border-azul/30 bg-white text-azul-forte hover:border-azul hover:text-marinho-600" : "border-linha bg-white/60 text-ardosia"
                      }`}
                    >
                      {cargo.cargo}
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
