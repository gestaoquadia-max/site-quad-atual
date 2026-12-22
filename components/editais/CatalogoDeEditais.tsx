"use client";

import Link from "next/link";
import { useState } from "react";
import type { Produto } from "@/lib/data";
import { TIPOS_DE_EDITAL, editaisPorConcurso, totalDosEditais, type TipoDeEdital } from "@/lib/editais";
import Onda from "@/components/home/Onda";

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// A página dos editais verticalizados gratuitos (/editais): busca por concurso, órgão ou cargo e filtro por tipo de
// corporação. Um cartão por concurso, com os cargos; cada cargo leva à página dele (/produtos/…), onde o pedido sai por R$ 0.
export default function CatalogoDeEditais({ produtos }: { produtos: Produto[] }) {
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState<TipoDeEdital | "todos">("todos");
  const concursos = editaisPorConcurso(produtos);
  const termo = normalizar(busca.trim());
  // Só os tipos que têm algum edital, para nenhum filtro dar em vazio.
  const tipos = TIPOS_DE_EDITAL.filter((t) => t.valor === "todos" || concursos.some((c) => c.tipo === t.valor));
  const visiveis = concursos.filter(
    (c) => (tipo === "todos" || c.tipo === tipo) && (!termo || normalizar(`${c.titulo} ${c.orgao ?? ""} ${c.cargos.map((x) => x.cargo).join(" ")}`).includes(termo)),
  );

  return (
    <>
      <section className="relative overflow-hidden bg-marinho-950 fundo-escuro-da-onda pb-[clamp(56px,6vw,80px)] pt-[clamp(40px,5vw,64px)] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_60%_at_80%_0%,rgba(0,107,255,0.24),transparent_70%)]" />
        <div className="conteiner relative">
          <nav aria-label="Trilha" className="mb-[clamp(28px,4vw,48px)] flex gap-2 text-[13px] text-[#7F90A8]">
            <Link href="/" className="text-prata hover:text-white">
              Início
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/produtos" className="text-prata hover:text-white">
              Materiais
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-[#DCE4EF]">
              Editais verticalizados
            </span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
            <div className="max-w-[760px] flex-[1_1_480px]">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-azul-ceu">Gratuito · {totalDosEditais(produtos)}</span>
              <h1 className="mb-[18px] mt-3 font-display text-[clamp(2.6rem,5.6vw,5rem)] font-extrabold leading-none tracking-[-0.045em]">Editais verticalizados</h1>
              <p className="max-w-[560px] text-[clamp(16px,1.4vw,18.5px)] leading-[1.6] text-[#B4C1D3]">
                O conteúdo programático do edital organizado por disciplina, para você acompanhar o que já estudou. Escolha o cargo, confirme o pedido
                sem pagamento e baixe o PDF em Minhas compras.
              </p>
            </div>
            <div className="flex w-full max-w-[460px] flex-[1_1_340px] flex-col gap-3">
              <label className="relative block">
                <span className="sr-only">Buscar edital</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8FA0B8" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar concurso, estado ou cargo"
                  className="h-[54px] w-full rounded-xl border border-white/[0.14] bg-white/[0.05] pl-[46px] pr-4 text-[15px] text-white outline-none transition-colors placeholder:text-[#8FA0B8] focus:border-azul-vivo focus:bg-white/[0.08]"
                />
              </label>
              <div role="group" aria-label="Tipo de concurso" className="flex flex-wrap gap-2">
                {tipos.map((t) => (
                  <button
                    key={t.valor}
                    type="button"
                    aria-pressed={tipo === t.valor}
                    onClick={() => setTipo(t.valor)}
                    className={`h-[38px] whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors ${
                      tipo === t.valor ? "border-azul-palido bg-azul-palido text-marinho-950" : "border-white/[0.14] bg-white/[0.04] text-[#DCE4EF] hover:border-white/40"
                    }`}
                  >
                    {t.rotulo}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      <Onda para="claro" />

      <section className="bg-nevoa py-[clamp(48px,6vw,72px)]">
        <div className="conteiner">
          <p aria-live="polite" className="mb-5 text-sm text-ardosia">
            {visiveis.length === concursos.length ? `${concursos.length} concursos` : `${visiveis.length} de ${concursos.length} concursos`}
          </p>
          {visiveis.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-linha-forte px-6 py-14 text-center">
              <p className="font-display text-lg font-bold text-tinta">Nenhum edital encontrado</p>
              <p className="mt-1.5 text-[15px] text-ardosia">Tente outro concurso, estado ou cargo.</p>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[clamp(14px,1.4vw,20px)]">
              {visiveis.map((c) => (
                <article key={c.titulo} className="flex flex-col gap-4 rounded-2xl border border-linha bg-nevoa-clara p-5 shadow-cartao">
                  <div>
                    <h2 className="font-display text-xl font-extrabold tracking-[-0.02em] text-tinta">{c.titulo}</h2>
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
          )}
        </div>
      </section>
    </>
  );
}
