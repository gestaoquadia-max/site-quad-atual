"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CONCURSOS_DAS_MENTORIAS, mentorias } from "@/lib/conteudo";

const [mentoria] = mentorias;

function Duracao({ numero }: { numero: string }) {
  return (
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      <span className="font-display text-[44px] font-extrabold leading-none tracking-[-0.04em] text-vinho">{numero}</span>
      <span className="text-sm font-semibold text-ardosia">meses de acesso</span>
    </span>
  );
}

// A insígnia do plano ao lado do nome (lib/conteudo.ts). Sem arte cadastrada, não aparece nada.
function Insignia({ src }: { src: string | null }) {
  if (!src) return null;
  return (
    <Image
      src={src}
      alt=""
      width={80}
      height={80}
      className="h-[clamp(56px,5vw,76px)] w-[clamp(56px,5vw,76px)] flex-none object-contain [filter:drop-shadow(0_6px_14px_rgba(0,0,0,0.35))]"
    />
  );
}

// Escolha da mentoria em dois passos, como a página de turmas: primeiro o concurso, com o brasão; depois a Mentoria,
// cujo botão leva ao checkout daquele concurso na Tutory (CONCURSOS_DAS_MENTORIAS). Desde 02/12/2026, um plano só.
// Sem concurso escolhido, o botão leva de volta à escolha. /mentorias?concurso=<id> já chega com ele escolhido (menu).
export default function PlanosDasMentorias() {
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const escolha = useRef<HTMLDivElement>(null);
  const concurso = CONCURSOS_DAS_MENTORIAS.find((c) => c.id === escolhido) ?? null;
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("concurso");
    // O endereço só existe no navegador: lido depois da montagem.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id && CONCURSOS_DAS_MENTORIAS.some((c) => c.id === id)) setEscolhido(id);
  }, []);

  function voltarParaAEscolha() {
    escolha.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    (escolha.current?.querySelector("button") as HTMLButtonElement | null)?.focus({ preventScroll: true });
  }

  // O botão da Mentoria: com o concurso, o link do checkout; sem ele, a volta para a escolha.
  function botaoDaMentoria(rotulo: string, className: string) {
    if (!concurso) {
      return (
        <button type="button" onClick={voltarParaAEscolha} className={className}>
          Escolha o concurso acima
        </button>
      );
    }
    return (
      <a href={concurso.checkout} target="_blank" rel="noopener" className={className}>
        {rotulo}
        <span className="sr-only"> para {concurso.titulo} (abre o checkout em nova aba)</span>
      </a>
    );
  }

  return (
    <section id="planos" className="scroll-mt-[110px] bg-nevoa py-[clamp(64px,8vw,120px)] text-tinta">
      <div className="conteiner">
        <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-extrabold tracking-[-0.035em]">Escolha sua mentoria</h2>

        {/* Passo 1: o concurso. */}
        <div ref={escolha} className="mt-[clamp(24px,3vw,36px)]">
          <h3 id="mentoria-concurso" className="mb-3.5 flex items-center gap-2.5 font-display text-lg font-extrabold">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-vinho text-sm text-white">1</span>
            Para qual concurso você vai se preparar?
          </h3>
          <div role="group" aria-labelledby="mentoria-concurso" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-2.5">
            {CONCURSOS_DAS_MENTORIAS.map((c) => {
              const ligado = escolhido === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={ligado}
                  onClick={() => setEscolhido(c.id)}
                  className={`flex min-h-[76px] items-center gap-3 rounded-[14px] border bg-superficie px-3.5 py-3 text-left shadow-cartao transition-[border-color,box-shadow] ${
                    ligado ? "border-vinho shadow-[0_0_0_3px_rgba(142,27,46,0.16)]" : "border-linha-forte hover:border-vinho/60"
                  }`}
                >
                  <Image src={c.brasao} alt="" width={48} height={48} className="h-12 w-12 flex-none object-contain" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-display text-[16px] font-extrabold leading-tight">{c.titulo}</span>
                    <span className="text-[12.5px] leading-snug text-ardosia">{c.subtitulo}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Passo 2: o plano. */}
        <h3 className="mb-3.5 mt-[clamp(32px,4vw,48px)] flex items-center gap-2.5 font-display text-lg font-extrabold">
          <span className={`grid h-7 w-7 place-items-center rounded-full text-sm text-white ${concurso ? "bg-vinho" : "bg-linha-forte"}`}>2</span>
          A Mentoria{concurso ? ` para ${concurso.titulo}` : ""}
        </h3>
        <div className="max-w-[760px]">
          <article className="relative flex flex-col gap-[22px] overflow-hidden rounded-3xl border border-linha-forte bg-superficie p-[clamp(26px,3vw,44px)] shadow-cartao-alto">
            {/* Faixa vinho no alto: o cartão claro se separa do fundo, que é da mesma família de cor. */}
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#8E1B2E,#E0425C)]" />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="flex items-center gap-4">
                <Insignia src={mentoria.insignia} />
                <h4 className="font-display text-[clamp(2.2rem,3.4vw,3rem)] font-extrabold leading-none tracking-[-0.04em]">{mentoria.nome}</h4>
              </span>
              <Duracao numero="12" />
            </div>
            <p className="text-[16.5px] leading-[1.6] text-ardosia-escura [text-wrap:pretty]">{mentoria.descricao}</p>
            <ul className="flex flex-col border-t border-linha">
              {mentoria.recursos.map((r) => (
                <li key={r} className="flex items-center gap-3 border-b border-linha py-[13px] text-[15.5px]">
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="flex-none text-vinho">
                    <path d="M3 8.5l3.2 3L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {r}
                </li>
              ))}
            </ul>
            {botaoDaMentoria(
              "Quero a Mentoria",
              "mt-auto inline-flex h-[54px] items-center justify-center rounded-[11px] border-[1.5px] border-vinho font-display text-base font-bold text-vinho transition-colors hover:bg-vinho hover:text-white",
            )}
          </article>

        </div>
        <p className="mt-4 text-[13px] text-ardosia">Valores e condições de pagamento aparecem no checkout, na Tutory.</p>
      </div>
    </section>
  );
}
