"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Produto } from "@/lib/data";
import { FEDERAIS, OUTROS, TIPOS_DE_EDITAL, editaisPorConcurso, totalDosEditais, type ConcursoDoEdital, type TipoDeEdital } from "@/lib/editais";
import Onda from "@/components/home/Onda";

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// "Rio Grande do Norte" → "rio-grande-do-norte" (para o endereço /editais?estado=rio-grande-do-norte)
const idDoEstado = (estado: string) => normalizar(estado).replace(/[^a-z0-9]+/g, "-");

type GrupoDoEstado = { estado: string; uf: string; concursos: ConcursoDoEdital[] };

// As bandeiras dos 26 estados, do Distrito Federal e do Brasil (para "Federais"), em public/images/bandeiras: símbolos
// oficiais, de domínio público, convertidos do Wikimedia Commons em 22/12/2026. Sem bandeira ("Outros"), a sigla.
const UFS_COM_BANDEIRA = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO BR".split(" "));

function Bandeira({ uf, estado, grande = false }: { uf: string; estado: string; grande?: boolean }) {
  const tamanho = grande ? "h-[30px] w-[45px]" : "h-9 w-[54px]";
  if (!UFS_COM_BANDEIRA.has(uf)) {
    return (
      <span className={`grid flex-none place-items-center rounded-md bg-marinho-900 font-display text-[13px] font-extrabold text-white ${tamanho}`}>{uf}</span>
    );
  }
  return (
    <span className={`relative flex-none overflow-hidden rounded-[5px] shadow-[0_0_0_1px_rgba(16,27,45,0.12),0_4px_10px_-4px_rgba(16,27,45,0.35)] ${tamanho}`}>
      <Image src={`/images/bandeiras/${uf.toLowerCase()}.webp`} alt={estado === FEDERAIS ? "Bandeira do Brasil" : `Bandeira de ${estado}`} fill sizes="54px" className="object-cover" />
    </span>
  );
}

// A Bahia primeiro (a casa do Quad), depois os estados em ordem alfabética, e por último Federais e Outros.
function porEstado(concursos: ConcursoDoEdital[]): GrupoDoEstado[] {
  const grupos = new Map<string, GrupoDoEstado>();
  for (const c of concursos) {
    const g = grupos.get(c.estado) ?? { estado: c.estado, uf: c.uf, concursos: [] };
    g.concursos.push(c);
    grupos.set(c.estado, g);
  }
  const peso = (e: string) => (e === "Bahia" ? 0 : e === FEDERAIS ? 2 : e === OUTROS ? 3 : 1);
  return [...grupos.values()].sort((a, b) => peso(a.estado) - peso(b.estado) || a.estado.localeCompare(b.estado, "pt-BR"));
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// A página dos editais verticalizados gratuitos (/editais). Desde 22/12/2026 abre pelos estados (uma grade de no máximo
// uns 28 blocos, por mais editais que entrem); o estado escolhido mostra um cartão por concurso, com os cargos, e cada
// cargo leva à página dele (/produtos/…), onde o pedido sai por R$ 0. A busca mostra os concursos de todos os estados.
export default function CatalogoDeEditais({ produtos }: { produtos: Produto[] }) {
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState<TipoDeEdital | "todos">("todos");
  const [estado, setEstado] = useState<string | null>(null);
  const lista = useRef<HTMLElement>(null);
  const concursos = editaisPorConcurso(produtos);
  const termo = normalizar(busca.trim());
  // Só os tipos que têm algum edital, para nenhum filtro dar em vazio.
  const tipos = TIPOS_DE_EDITAL.filter((t) => t.valor === "todos" || concursos.some((c) => c.tipo === t.valor));
  const doTipo = concursos.filter((c) => tipo === "todos" || c.tipo === tipo);
  const estados = porEstado(doTipo);
  const encontrados = termo ? doTipo.filter((c) => normalizar(`${c.titulo} ${c.orgao ?? ""} ${c.estado} ${c.cargos.map((x) => x.cargo).join(" ")}`).includes(termo)) : [];
  // O estado escolhido, se ainda tiver edital no filtro de tipo; senão, volta a grade.
  const aberto = !termo ? estados.find((g) => idDoEstado(g.estado) === estado) : undefined;

  // Endereço compartilhável: /editais?estado=bahia abre já no estado.
  useEffect(() => {
    const doEndereco = new URLSearchParams(window.location.search).get("estado");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o endereço só existe no navegador.
    if (doEndereco) setEstado(doEndereco);
  }, []);

  function abrir(novo: string | null) {
    setEstado(novo);
    const url = new URL(window.location.href);
    if (novo) url.searchParams.set("estado", novo);
    else url.searchParams.delete("estado");
    window.history.replaceState(null, "", url);
    lista.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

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

      <section ref={lista} className="scroll-mt-24 bg-nevoa py-[clamp(48px,6vw,72px)]">
        <div className="conteiner">
          {termo ? (
            <>
              <p aria-live="polite" className="mb-5 text-sm text-ardosia">
                {plural(encontrados.length, "concurso encontrado", "concursos encontrados")}
              </p>
              {encontrados.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-linha-forte px-6 py-14 text-center">
                  <p className="font-display text-lg font-bold text-tinta">Nenhum edital encontrado</p>
                  <p className="mt-1.5 text-[15px] text-ardosia">Tente outro concurso, estado ou cargo.</p>
                </div>
              ) : (
                <GradeDeConcursos concursos={encontrados} comEstado />
              )}
            </>
          ) : aberto ? (
            <>
              <button type="button" onClick={() => abrir(null)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-azul-forte hover:text-marinho-600">
                ← Todos os estados
              </button>
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 className="flex items-center gap-3.5 font-display text-[clamp(1.7rem,3vw,2.3rem)] font-extrabold tracking-[-0.035em] text-tinta">
                  <Bandeira uf={aberto.uf} estado={aberto.estado} grande />
                  {aberto.estado}
                </h2>
                <span className="text-sm text-ardosia">
                  {plural(aberto.concursos.length, "concurso", "concursos")} · {plural(aberto.concursos.reduce((n, c) => n + c.cargos.length, 0), "cargo", "cargos")}
                </span>
              </div>
              <GradeDeConcursos concursos={aberto.concursos} />
            </>
          ) : (
            <>
              <h2 className="mb-1.5 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold tracking-[-0.03em] text-tinta">Escolha o estado</h2>
              <p className="mb-6 text-[15px] text-ardosia">{plural(estados.length, "grupo", "grupos")} · {plural(doTipo.length, "concurso", "concursos")}</p>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-[clamp(12px,1.2vw,16px)]">
                {estados.map((g) => (
                  <li key={g.estado}>
                    <button
                      type="button"
                      onClick={() => abrir(idDoEstado(g.estado))}
                      className="flex h-full w-full items-center gap-4 rounded-2xl border border-linha bg-nevoa-clara p-4 text-left shadow-cartao transition-[border-color,transform] duration-200 hover:-translate-y-[2px] hover:border-azul/40"
                    >
                      <Bandeira uf={g.uf} estado={g.estado} />
                      <span className="flex min-w-0 flex-col">
                        <span className="font-display text-[17px] font-extrabold leading-tight tracking-[-0.01em] text-tinta">{g.estado}</span>
                        <span className="mt-0.5 text-[13px] text-ardosia">{plural(g.concursos.length, "concurso", "concursos")}</span>
                        <span className="mt-1 truncate text-[12.5px] font-semibold text-azul-forte">{g.concursos.map((c) => c.titulo.replace(/\s+\d{4}$/, "")).filter((x, i, a) => a.indexOf(x) === i).join(" · ")}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </>
  );
}

// Um cartão por concurso, com os cargos; na busca, com o estado embaixo do órgão.
function GradeDeConcursos({ concursos, comEstado = false }: { concursos: ConcursoDoEdital[]; comEstado?: boolean }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[clamp(14px,1.4vw,20px)]">
      {concursos.map((c) => (
        <article key={c.titulo} className="flex flex-col gap-4 rounded-2xl border border-linha bg-nevoa-clara p-5 shadow-cartao">
          <div className="flex items-center gap-3.5">
            {c.brasao && (
              <span className="h-16 w-16 flex-none rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-linha">
                <span className="relative block h-full w-full">
                  <Image src={c.brasao} alt={`Brasão: ${c.orgao ?? c.titulo}`} fill sizes="64px" className="object-contain" />
                </span>
              </span>
            )}
            <div className="min-w-0">
              <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-tinta">{c.titulo}</h3>
              {c.orgao && <p className="mt-0.5 text-[13.5px] text-ardosia">{c.orgao}</p>}
              {comEstado && c.estado !== OUTROS && !c.orgao?.includes(c.estado) && <p className="mt-0.5 text-[13px] font-semibold text-azul-forte">{c.estado}</p>}
            </div>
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
  );
}
