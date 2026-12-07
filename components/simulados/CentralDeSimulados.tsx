"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { brasaoDoConcurso } from "@/lib/brasoes";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { ErroDaApi } from "@/lib/http";
import { prazoEmTexto } from "@/lib/format";
import TextoDoProduto from "@/components/TextoDoProduto";
import { inscreverSeDeGraca } from "@/lib/loja";
import { rotaComDestino } from "@/lib/redirecionamento";
import { useSessaoAtiva } from "@/lib/usuario";
import type { Combo as ComboDaLoja } from "@/lib/combos";
import type { Produto } from "@/lib/data";
import { idDoItem } from "@/lib/itens";
import { FORMATOS_DO_MATERIAL, aVenda, alvoDaOferta, formatoInicial, ofertaDo, rotuloDeIndisponivel, type FormatoDoMaterial } from "@/lib/materiais";
import type { SimuladoExtra } from "@/lib/vitrine";
import CartaoCombo from "../combos/CartaoCombo";
import SugestoesDoProduto from "../sugestoes/SugestoesDoProduto";
import { alvoEmTexto } from "@/lib/sugestoes";
import Onda from "@/components/home/Onda";
import SeloDoEspecial from "../SeloDoEspecial";
import { especialDo, precoDoEspecial, useMeusEspeciais, type AlvoProcurado, type EspecialDoAlvo, type LoteEspecial } from "@/lib/especiais";
import {
  dataCurta,
  destaqueDa,
  formatosDa,
  hojeEmBrasilia,
  precoOuACadastrar,
  ROTULO_DO_FORMATO,
  situacaoDa,
  validarCompra,
  type Carreira,
  type DestaqueDaEdicao,
  type Edicao,
  type FormatoDeEstudo,
  type Situacao,
} from "@/lib/simulados";

export type Modo = "presenciais" | "individuais" | "combos";

// O lote especial de uma edição numa modalidade (lib/especiais.ts): a inscrição presencial e o PDF são simulados na
// API; o impresso é um item. O gratuito não tem especial.
function especialDaEdicao(lista: LoteEspecial[] | null, e: Edicao, modalidade: "presencial" | FormatoDeEstudo | null): EspecialDoAlvo | null {
  let alvo: AlvoProcurado | null = null;
  if (modalidade === "presencial" && e.presencial?.preco) alvo = { tipo: "SIMULADO", id: e.presencial.sku };
  else if (modalidade === "pdf" && e.pdf?.preco) alvo = { tipo: "SIMULADO", id: e.pdf.sku };
  else if (modalidade === "impresso" && e.impresso?.preco) alvo = { tipo: "ITEM", id: e.impresso.sku, plataforma: "IMPRESSO" };
  return especialDo(lista, alvo);
}

// O preço da edição: o especial, quando o aluno tem, senão o da vitrine.
function precoDaEdicao(preco: number | null, especial: EspecialDoAlvo | null) {
  return especial ? precoDoEspecial(especial.precoEmCentavos) : precoOuACadastrar(preco);
}

// O preço normal riscado ao lado do especial (só quando o especial é menor).
function Riscado({ especial }: { especial: EspecialDoAlvo | null }) {
  if (!especial || especial.precoNormalEmCentavos <= especial.precoEmCentavos) return null;
  return <s className="mr-1.5 text-[0.7em] font-semibold opacity-70">{precoDoEspecial(especial.precoNormalEmCentavos)}</s>;
}

const ABAS: { modo: Modo; numero: string; titulo: string; legenda: string }[] = [
  { modo: "presenciais", numero: "01", titulo: "Presenciais", legenda: "Inscrição na aplicação" },
  { modo: "individuais", numero: "02", titulo: "Individuais", legenda: "Simulados extras, PDF ou impresso" },
  { modo: "combos", numero: "03", titulo: "Combos", legenda: "Pacotes de edições" },
];

type EdicaoComSituacao = Edicao & { st: Situacao };

const SELOS = {
  abertas: "bg-sucesso-fundo text-sucesso",
  breve: "bg-nevoa-clara text-[#4A5A70]",
  esgotado: "bg-[#FFF0D9] text-[#8A4B00]",
  estudo: "bg-azul-palido text-azul-forte",
  // Destaque de uma edição pedido pelo Quad (destaqueDa, lib/simulados.ts).
  especial: "bg-laranja text-white",
};

function Selo({ tom, children }: { tom: keyof typeof SELOS; children: React.ReactNode }) {
  return <span className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold ${SELOS[tom]}`}>{children}</span>;
}

// Texto explicativo atrás do (i): abre ao clicar ou tocar, fecha com Esc, clique fora ou novo clique.
function Dica({ id, aberta, onAlternar, children }: { id: string; aberta: boolean; onAlternar: () => void; children: React.ReactNode }) {
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="Mais informações"
        aria-expanded={aberta}
        aria-controls={id}
        data-dica=""
        onClick={onAlternar}
        className="grid h-[26px] w-[26px] place-items-center rounded-full border border-linha-forte bg-superficie font-display text-[13px] font-bold text-ardosia-escura hover:border-azul hover:text-azul"
      >
        i
      </button>
      {aberta && (
        <span
          id={id}
          role="note"
          data-dica=""
          className="absolute left-0 top-[calc(100%+8px)] z-20 w-[min(320px,80vw)] animate-[q-surgir_160ms_ease_both] rounded-xl bg-marinho-950 p-3.5 text-[13.5px] font-normal leading-[1.5] tracking-normal text-[#DCE4EF] shadow-[0_20px_40px_-16px_rgba(0,0,0,0.6)]"
        >
          {children}
        </span>
      )}
    </span>
  );
}

function Numero({ n, destaque }: { n: number; destaque: boolean }) {
  return (
    <span className={`grid h-[60px] w-[60px] flex-none place-items-center rounded-xl leading-none ${destaque ? "bg-white/10 text-white" : "bg-azul-gelo text-azul-forte"}`}>
      <span className="text-center">
        <span className="block text-[10px] font-bold tracking-[0.1em]">Nº</span>
        <span className="font-display text-[22px] font-extrabold">{n}</span>
      </span>
    </span>
  );
}

// Título do simulado: SIMULADO + NÚMERO + CONCURSO ("Simulado 80 SD-PMBA", decisão de 10/11/2026).
function tituloDoSimulado(numero: number, concurso: string) {
  return [`Simulado ${numero}`, concurso].filter(Boolean).join(" ");
}

function LinhaDaEdicao({ e, concurso, destaque, selecionada, onSelecionar, tipo, acao }: {
  e: EdicaoComSituacao;
  concurso: string;
  destaque?: DestaqueDaEdicao | null;
  selecionada: boolean;
  onSelecionar: () => void;
  tipo: "aberta" | "breve" | "anterior";
  acao?: React.ReactNode;
}) {
  const formatos = formatosDa(e).filter((f) => f.oferta.disponivel).map((f) => ROTULO_DO_FORMATO[f.formato].curto);
  const pres = e.presencial;
  const prazo = pres?.vendaAte ? prazoEmTexto(pres.vendaAte) : null;
  const linha =
    tipo === "anterior"
      ? [e.data && `Aplicado em ${dataCurta(e.data)}`, ...formatos].filter(Boolean).join(" · ")
      : e.st.confirmada
        ? [dataCurta(e.data!), e.horario, e.local].join(" · ")
        : "Data e horário ainda não definidos";
  const conteudo = (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border px-3 py-3 transition-colors sm:pr-4 ${
        destaque ? "relative border-transparent" : ""
      } ${selecionada ? `${destaque ? "" : "border-marinho-900"} bg-marinho-900 text-white` : `${destaque ? "" : "border-linha hover:border-azul/50"} bg-superficie`}`}
    >
      <button type="button" onClick={onSelecionar} aria-pressed={selecionada} className="flex min-w-0 flex-[1_1_320px] items-center gap-4 text-left">
        <Numero n={e.numero} destaque={selecionada} />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display text-lg font-extrabold tracking-[-0.01em]">
              {tituloDoSimulado(e.numero, concurso)}
              {tipo === "anterior" ? " — Já realizado" : ""}
            </span>
            {tipo === "aberta" && (
              <Selo tom={e.st.inscricao === "abertas" ? "abertas" : "esgotado"}>
                {e.st.inscricao === "esgotado" ? "Esgotado" : e.st.inscricao === "encerradas" ? "Inscrições encerradas" : "Inscrições abertas"}
              </Selo>
            )}
            {tipo === "breve" && <Selo tom="breve">A confirmar</Selo>}
            {destaque && <Selo tom="especial">{destaque.selo}</Selo>}
          </span>
          <span className={`text-sm ${selecionada ? "text-prata-clara" : "text-ardosia"}`}>{linha}</span>
          {tipo === "aberta" && e.st.inscricao !== "encerradas" && pres?.vagas != null && (
            <span className={`text-[13px] font-semibold ${selecionada ? "text-azul-ceu" : "text-azul-forte"}`}>
              {pres.vagasRestantes ?? pres.vagas} de {pres.vagas} vagas disponíveis
            </span>
          )}
          {tipo === "aberta" && e.st.inscricao === "abertas" && prazo && (
            <span className={`text-[13px] ${selecionada ? "text-prata-clara" : "text-ardosia"}`}>Inscrições até {prazo}</span>
          )}
        </span>
      </button>
      <div className="ml-auto flex flex-wrap items-center gap-3">
        {tipo === "anterior" && formatos.length > 0 && <Selo tom="estudo">Para estudo</Selo>}
        {acao}
      </div>
    </div>
  );
  if (!destaque) return conteudo;
  // A edição em destaque (pedido de 26/11/2026: "borda ativa" no Simulado 82): uma luz laranja que gira em volta da
  // linha, com brilho por fora. Quem pede menos movimento no sistema vê a borda laranja parada.
  return (
    <div className="relative overflow-hidden rounded-[18px] p-[2px] shadow-[0_0_30px_-6px_rgba(242,90,12,0.8)]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -ml-[800px] -mt-[800px] h-[1600px] w-[1600px] animate-[spin_3.5s_linear_infinite] bg-[conic-gradient(from_0deg,rgba(242,90,12,0.25)_0deg,#FF7A2E_50deg,#FFB27A_90deg,#F25A0C_130deg,rgba(242,90,12,0.25)_200deg,rgba(242,90,12,0.25)_360deg)] motion-reduce:animate-none motion-reduce:bg-[#F25A0C]"
      />
      {conteudo}
    </div>
  );
}

// O PDF e o impresso do simulado extra, com os nomes dos formatos da Central (ROTULO_DO_FORMATO).
const FORMATO_DO_EXTRA: Record<FormatoDoMaterial, FormatoDeEstudo> = { digital: "pdf", impresso: "impresso" };

// Um simulado extra na aba Individuais: o nome do cadastro e os formatos à venda, com o preço de cada um.
function LinhaDoExtra({ p, selecionada, onSelecionar }: { p: Produto; selecionada: boolean; onSelecionar: () => void }) {
  const formatos = FORMATOS_DO_MATERIAL.flatMap((f) => {
    const o = ofertaDo(p, f);
    return o ? [`${ROTULO_DO_FORMATO[FORMATO_DO_EXTRA[f]].curto} ${o.preco}`] : [];
  });
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border px-3 py-3 transition-colors sm:pr-4 ${
        selecionada ? "border-marinho-900 bg-marinho-900 text-white" : "border-linha bg-superficie hover:border-azul/50"
      }`}
    >
      <button type="button" onClick={onSelecionar} aria-pressed={selecionada} className="flex min-w-0 flex-[1_1_320px] items-center gap-4 text-left">
        <span className={`grid h-[60px] w-[60px] flex-none place-items-center rounded-xl ${selecionada ? "bg-white/10 text-white" : "bg-azul-gelo text-azul-forte"}`} aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
            <path d="M14 3v5h5M9 13l2 2 4-4" />
          </svg>
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-lg font-extrabold tracking-[-0.01em]">{p.nome}</span>
          <span className={`text-sm ${selecionada ? "text-prata-clara" : "text-ardosia"}`}>{formatos.join(" · ")}</span>
        </span>
      </button>
      <div className="ml-auto flex flex-wrap items-center gap-3">
        {p.esgotado ? <Selo tom="esgotado">Indisponível</Selo> : <Selo tom="estudo">Simulado extra</Selo>}
      </div>
    </div>
  );
}

function Vazio({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border-[1.5px] border-dashed border-[#C9D3E0] px-5 py-8 text-center text-[15px] text-ardosia">{children}</p>;
}

function TituloComDica({ id, titulo, dica, aberta, onAlternar }: { id: string; titulo: string; dica: string; aberta: boolean; onAlternar: () => void }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-extrabold tracking-[-0.03em]">{titulo}</h2>
      <Dica id={id} aberta={aberta} onAlternar={onAlternar}>
        {dica}
      </Dica>
    </div>
  );
}

// `carreiras` vem da vitrine da API (null = a API não respondeu). Combos ainda não existem lá.
export default function CentralDeSimulados({
  carreiras: recebidas,
  combos,
  extras,
  modoInicial,
  carreiraInicial,
}: {
  carreiras: Carreira[] | null;
  // Combos da API só de simulados (lib/combos.ts), com as carreiras dos simulados de cada um (app/simulados/page.tsx).
  combos: (ComboDaLoja & { carreiras: string[] })[];
  // Aba Individuais (16/11/2026): só os simulados extras, os que não foram aplicados no presencial (lib/vitrine.ts).
  // As edições já aplicadas, em PDF e impressas, ficam em Presenciais, em "Edições anteriores".
  extras: SimuladoExtra[];
  modoInicial: Modo;
  carreiraInicial: string | null;
}) {
  const carreiras = recebidas ?? [];
  const { addItem } = useCart();
  const router = useRouter();
  const caminho = usePathname();
  const sessaoAtiva = useSessaoAtiva();
  // Os especiais do aluno logado, uma leitura para a Central inteira.
  const especiais = useMeusEspeciais();
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [idDaCarreira, setIdDaCarreira] = useState(carreiraInicial ?? carreiras[0]?.id ?? "");
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [formato, setFormato] = useState<FormatoDeEstudo | null>(null);
  const [extraSelecionado, setExtraSelecionado] = useState<string | null>(null);
  const [dica, setDica] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const painel = useRef<HTMLDivElement>(null);

  // Fecha a dica aberta com Esc ou clique fora dela.
  useEffect(() => {
    if (!dica) return;
    const fechar = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest("[data-dica]")) setDica(null);
    };
    document.addEventListener("keydown", fechar);
    document.addEventListener("pointerdown", fechar);
    return () => {
      document.removeEventListener("keydown", fechar);
      document.removeEventListener("pointerdown", fechar);
    };
  }, [dica]);

  const hoje = hojeEmBrasilia();
  const carreira: Carreira = carreiras.find((c) => c.id === idDaCarreira) ?? carreiras[0] ?? { id: "", nome: "", curto: "", edicoes: [] };
  const edicoes: EdicaoComSituacao[] = carreira.edicoes
    .filter((e) => e.publicado)
    .map((e) => ({ ...e, st: situacaoDa(e, hoje) }))
    .sort((a, b) => a.numero - b.numero);
  // As encerradas pelo vendaAte (lib/simulados.ts) ficam aqui, com o selo e sem o botão, enquanto a vitrine ainda as
  // mandar: no instante do vendaAte a API tira a edição da vitrine, e ela sai da Central quando o cache (60 s) virar.
  const abertas = edicoes.filter((e) => e.st.temporal !== "realizado" && e.st.confirmada && e.st.inscricao !== "a-confirmar");
  const emBreve = edicoes.filter((e) => e.st.temporal !== "realizado" && !abertas.includes(e));
  const anteriores = edicoes.filter((e) => e.st.temporal === "realizado").sort((a, b) => b.numero - a.numero);
  const extrasDaCarreira = extras.filter((x) => x.carreira.id === carreira.id).map((x) => x.produto);
  // O combo aparece na carreira dos simulados dele; sem carreira conhecida, em todas (17/11/2026).
  const combosDaCarreira = combos.filter((c) => c.carreiras.length === 0 || c.carreiras.includes(carreira.id));

  const lista = modo === "presenciais" ? [...abertas, ...emBreve, ...anteriores] : [];
  const atual = lista.find((e) => e.numero === selecionada) ?? lista[0] ?? null;
  const extraAtual = modo === "individuais" ? (extrasDaCarreira.find((p) => p.slug === extraSelecionado) ?? extrasDaCarreira[0] ?? null) : null;

  function atualizarEndereco(m: Modo, c: string) {
    const url = new URL(window.location.href);
    if (m === "presenciais") url.searchParams.delete("modo");
    else url.searchParams.set("modo", m === "individuais" ? "individual" : "combos");
    url.searchParams.set("c", c);
    window.history.replaceState(null, "", url);
  }

  function trocarModo(m: Modo) {
    setModo(m);
    setSelecionada(null);
    setExtraSelecionado(null);
    setFormato(null);
    setDica(null);
    atualizarEndereco(m, idDaCarreira);
  }

  function trocarCarreira(c: Carreira) {
    setIdDaCarreira(c.id);
    setSelecionada(null);
    setExtraSelecionado(null);
    setFormato(null);
    atualizarEndereco(modo, c.id);
  }

  // No celular o painel fica abaixo da lista: leva a pessoa até ele.
  function irAoPainel() {
    if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => painel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function selecionar(n: number) {
    setSelecionada(n);
    setFormato(null);
    irAoPainel();
  }

  function selecionarExtra(slug: string) {
    setExtraSelecionado(slug);
    irAoPainel();
  }

  // O simulado extra vai ao carrinho como material (o mesmo de CompraDoMaterial), pelo item do formato na API. O combo
  // de simulados (lib/vitrine.ts) vai como o simulado em PDF que ele é na API.
  function comprarExtra(p: Produto, f: FormatoDoMaterial) {
    const oferta = ofertaDo(p, f);
    if (!oferta || !aVenda(oferta)) return;
    setAviso(null);
    const simulado = extras.find((x) => x.produto === p)?.simulado;
    if (simulado) {
      addItem({
        id: `produto:simulado:${simulado}`,
        tipo: "produto",
        nome: p.nome,
        tag: "PDF · Download na área do aluno",
        preco: oferta.preco,
        formato: "digital",
        imagem: p.imagem,
        alvo: { atividade: { tipo: "SIMULADO", id: simulado } },
      });
      return;
    }
    addItem({
      id: `${idDoItem("produto", oferta.slug)}${f === "impresso" ? ":impresso" : ""}`,
      tipo: "produto",
      nome: p.nome,
      tag: f === "impresso" ? "Impresso · Retirar no Quad" : "PDF · Download na área do aluno",
      preco: oferta.preco,
      formato: f,
      alvo: oferta.idNaApi ? alvoDaOferta(oferta, f) : undefined,
    });
  }

  function comprar(item: Parameters<typeof addItem>[0], validacao: ReturnType<typeof validarCompra>) {
    if (!validacao.ok) {
      setAviso(validacao.motivo);
      return;
    }
    setAviso(null);
    addItem(item);
  }

  async function inscreverPresencial(e: EdicaoComSituacao) {
    // Edição gratuita: inscrição direta pela conta (POST /api/inscricoes/eu), sem carrinho.
    if (e.presencial?.preco === 0) {
      const validacao = validarCompra(carreiras, carreira.id, e.numero, "presencial");
      if (!validacao.ok) return setAviso(validacao.motivo);
      if (!sessaoAtiva) return router.push(rotaComDestino("/entrar", `${caminho}${window.location.search}`));
      setAviso(null);
      try {
        await inscreverSeDeGraca("SIMULADO", e.presencial.sku);
        router.push("/checkout/confirmacao?status=inscricao");
      } catch (erro) {
        setAviso(erro instanceof ErroDaApi ? erro.message : "Não foi possível fazer a inscrição. Verifique sua internet e tente novamente.");
      }
      return;
    }
    comprar(
      {
        id: `simulado:${carreira.id}:${e.numero}:presencial`,
        tipo: "simulado",
        nome: `${tituloDoSimulado(e.numero, carreira.curto)} — Inscrição presencial`,
        tag: e.data ? `${dataCurta(e.data)} · ${e.horario}` : undefined,
        preco: precoDaEdicao(e.presencial?.preco ?? null, especialDaEdicao(especiais, e, "presencial")),
        ...(especialDaEdicao(especiais, e, "presencial") && { precoDaVitrine: precoOuACadastrar(e.presencial?.preco ?? null) }),
        simulado: { carreira: carreira.id, edicao: e.numero, modalidade: "presencial", sku: e.presencial!.sku },
      },
      validarCompra(carreiras, carreira.id, e.numero, "presencial"),
    );
  }

  const contagem = (c: Carreira) =>
    c.edicoes.filter((e) => {
      const s = situacaoDa(e, hoje);
      return e.publicado && s.temporal !== "realizado" && s.confirmada && s.inscricao === "abertas";
    }).length;

  const temExemplo = carreira.edicoes.some((e) => e.exemplo);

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
            <Link href="/eventos" className="text-prata hover:text-white">
              Eventos
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-[#DCE4EF]">
              Simulados do Quad
            </span>
          </nav>
          <h1 className="mb-[18px] font-display text-[clamp(2.6rem,5.6vw,5rem)] font-extrabold leading-none tracking-[-0.045em]">Simulados do Quad</h1>
          <p className="max-w-[540px] text-[clamp(16px,1.4vw,18.5px)] leading-[1.6] text-[#B4C1D3]">Escolha sua carreira e encontre a melhor forma de testar seus conhecimentos.</p>
        </div>
      </section>
      <Onda para="claro" />

      <section className="bg-nevoa pb-[clamp(56px,7vw,96px)] pt-[clamp(32px,4vw,44px)]">
        <div className="conteiner">
          {/* Abas */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
            {/* display: contents: as abas ficam na mesma grade do atalho "Meus simulados", que não é uma aba. */}
            <div role="tablist" aria-label="Modalidades de simulado" className="contents">
            {ABAS.map((a) => {
              const ativa = modo === a.modo;
              return (
                <button
                  key={a.modo}
                  type="button"
                  role="tab"
                  aria-selected={ativa}
                  onClick={() => trocarModo(a.modo)}
                  className={`flex min-h-[72px] items-center gap-3.5 rounded-2xl border px-4 text-left transition-colors ${
                    ativa ? "border-marinho-950 bg-marinho-950 text-white" : "border-linha bg-superficie hover:border-azul/50"
                  }`}
                >
                  <span className={`grid h-10 w-10 flex-none place-items-center rounded-[10px] font-display text-sm font-extrabold ${ativa ? "bg-azul text-white" : "bg-azul-gelo text-azul-forte"}`}>
                    {a.numero}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="font-display text-[17px] font-bold">{a.titulo}</span>
                    <span className={`text-[13px] ${ativa ? "text-prata-clara" : "text-ardosia"}`}>{a.legenda}</span>
                  </span>
                </button>
              );
            })}
            </div>
            <Link
              href="/aluno/materiais"
              className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-dashed border-[#B9C6D6] px-4 text-tinta hover:border-azul hover:text-tinta"
            >
              <span className="flex flex-col gap-0.5">
                <span className="font-display text-[17px] font-bold">Meus simulados</span>
                <span className="text-[13px] text-ardosia">Acessar o que já comprei</span>
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {carreiras.length === 0 ? (
            <p
              role={recebidas === null ? "alert" : undefined}
              className="mt-[clamp(36px,4vw,52px)] rounded-[18px] border-[1.5px] border-dashed border-[#C9D3E0] px-5 py-12 text-center text-[15px] text-ardosia"
            >
              {recebidas === null
                ? "Não foi possível carregar os simulados agora. Tente novamente em instantes."
                : "Nenhum simulado com inscrições abertas no momento. As próximas edições aparecem aqui assim que forem publicadas."}
            </p>
          ) : (
          <>
          {/* Carreira */}
          <h2 className="mb-5 mt-[clamp(36px,4vw,52px)] font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-extrabold tracking-[-0.03em]">Escolha a carreira</h2>
          <div role="radiogroup" aria-label="Carreira" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3">
            {carreiras.map((c) => {
              const marcada = c.id === carreira.id;
              const n = contagem(c);
              const legenda =
                c.edicoes.length === 0
                  ? extras.some((x) => x.carreira.id === c.id)
                    ? "Simulados extras disponíveis"
                    : "Sem simulados disponíveis"
                  : n === 0 ? "Nenhuma inscrição aberta" : n === 1 ? "1 edição com inscrições abertas" : `${n} edições com inscrições abertas`;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={marcada}
                  onClick={() => trocarCarreira(c)}
                  className={`flex min-h-[100px] items-center gap-3.5 rounded-2xl border px-4 py-4 text-left transition-[background-color,border-color,box-shadow] ${
                    marcada ? "border-azul bg-azul text-white shadow-[0_16px_32px_-18px_rgba(0,107,255,0.9)]" : "border-linha bg-superficie hover:border-azul/50"
                  }`}
                >
                  {/* O brasão do concurso, como na escolha das Turmas; sem brasão, o escudo genérico. */}
                  {brasaoDoConcurso(c.id) ? (
                    <Image src={brasaoDoConcurso(c.id)!} alt="" width={48} height={48} className="h-12 w-12 flex-none object-contain" />
                  ) : (
                    <span className={`grid h-[42px] w-[42px] flex-none place-items-center rounded-[11px] ${marcada ? "bg-white/[0.18]" : "bg-azul-gelo text-azul-forte"}`} aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
                        <path d="M9 12l2 2 4-4" />
                      </svg>
                    </span>
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-display text-[17px] font-bold leading-tight">{c.curto}</span>
                    <span className={`text-[13px] font-medium leading-tight ${marcada ? "text-white" : n > 0 ? "text-sucesso" : "text-ardosia"}`}>{legenda}</span>
                  </span>
                  <span className={`grid h-[22px] w-[22px] flex-none place-items-center rounded-full ${marcada ? "bg-white text-azul" : "border-[1.5px] border-[#B9C6D6]"}`} aria-hidden="true">
                    {marcada && (
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                        <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {temExemplo && (
            <p className="mt-6 rounded-xl border border-dashed border-[#9DB0C8] bg-white/70 px-4 py-3 text-[13.5px] text-[#4A5A70]">
              <strong className="font-semibold">Edições de exemplo.</strong> Números, datas, horários e vagas são ilustrativos e ainda sem preço. As inscrições e as compras abrem
              quando a equipe cadastrar as edições reais.
            </p>
          )}

          <div className="mt-[clamp(32px,4vw,48px)] grid items-start gap-[clamp(24px,3vw,44px)] lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex min-w-0 flex-col gap-10">
              {modo === "presenciais" && carreira.edicoes.length === 0 ? (
                <Vazio>Ainda não temos simulados presenciais disponíveis para esta carreira.</Vazio>
              ) : modo === "presenciais" ? (
                <>
                  <div>
                    <TituloComDica
                      id="dica-abertas"
                      titulo="Inscrições abertas"
                      dica="Simulados com inscrições liberadas. Você pode se inscrever antecipadamente em qualquer edição disponível."
                      aberta={dica === "abertas"}
                      onAlternar={() => setDica(dica === "abertas" ? null : "abertas")}
                    />
                    <div className="flex flex-col gap-2.5">
                      {abertas.length === 0 && <Vazio>Nenhuma edição com inscrições abertas no momento.</Vazio>}
                      {abertas.map((e) => (
                        <LinhaDaEdicao
                          concurso={carreira.curto}
                          destaque={destaqueDa(carreira.id, e.numero)}
                          key={e.numero}
                          e={e}
                          tipo="aberta"
                          selecionada={atual?.numero === e.numero}
                          onSelecionar={() => selecionar(e.numero)}
                          acao={
                            e.st.inscricao === "encerradas" ? undefined : (
                            <span className="flex items-center gap-3">
                              <span className={`font-display text-[15px] font-bold ${atual?.numero === e.numero ? "text-white" : ""}`}>
                                <Riscado especial={especialDaEdicao(especiais, e, "presencial")} />
                                {precoDaEdicao(e.presencial?.preco ?? null, especialDaEdicao(especiais, e, "presencial"))}
                              </span>
                              <button
                                type="button"
                                disabled={!e.st.vendePresencial}
                                onClick={() => inscreverPresencial(e)}
                                className="btn-q btn-q-azul h-11 px-4 text-sm disabled:cursor-not-allowed disabled:bg-[#C9D3E0] disabled:text-[#4A5A70] disabled:shadow-none"
                              >
                                Inscrever-se
                              </button>
                            </span>
                            )
                          }
                        />
                      ))}
                    </div>
                  </div>
                  {emBreve.length > 0 && (
                    <div>
                      <TituloComDica
                        id="dica-breve"
                        titulo="Em breve"
                        dica="Edições previstas que ainda não estão disponíveis para inscrição. Data, horário e local ainda não confirmados. A inscrição só abre após a confirmação."
                        aberta={dica === "breve"}
                        onAlternar={() => setDica(dica === "breve" ? null : "breve")}
                      />
                      <div className="flex flex-col gap-2.5">
                        {emBreve.map((e) => (
                          <LinhaDaEdicao
                            concurso={carreira.curto}
                            destaque={destaqueDa(carreira.id, e.numero)}
                            key={e.numero}
                            e={e}
                            tipo="breve"
                            selecionada={atual?.numero === e.numero}
                            onSelecionar={() => selecionar(e.numero)}
                            acao={
                              <span className="inline-flex h-11 items-center rounded-[10px] border border-linha-forte px-4 text-sm font-semibold text-ardosia">
                                Inscrições ainda não disponíveis
                              </span>
                            }
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="border-t border-linha pt-10">
                    <TituloComDica
                      id="dica-anteriores"
                      titulo="Edições anteriores"
                      dica="Simulados já realizados presencialmente que podem continuar disponíveis para estudo, conforme os formatos ofertados."
                      aberta={dica === "anteriores"}
                      onAlternar={() => setDica(dica === "anteriores" ? null : "anteriores")}
                    />
                    <div className="flex flex-col gap-2.5">
                      {anteriores.length === 0 && <Vazio>Nenhuma edição anterior disponível para compra.</Vazio>}
                      {anteriores.map((e) => (
                        <LinhaDaEdicao key={e.numero} e={e} concurso={carreira.curto} tipo="anterior" selecionada={atual?.numero === e.numero} onSelecionar={() => selecionar(e.numero)} />
                      ))}
                    </div>
                  </div>
                </>
              ) : modo === "individuais" ? (
                <div>
                  <TituloComDica
                    id="dica-individuais"
                    titulo="Simulados individuais"
                    dica="Simulados extras, que não foram aplicados presencialmente. Compre no formato que preferir: cada formato tem preço próprio. As edições já aplicadas estão em Presenciais, em Edições anteriores."
                    aberta={dica === "individuais"}
                    onAlternar={() => setDica(dica === "individuais" ? null : "individuais")}
                  />
                  <div className="flex flex-col gap-2.5">
                    {extrasDaCarreira.length === 0 && (
                      <Vazio>Nenhum simulado extra disponível para esta carreira no momento. As edições já aplicadas estão em Presenciais, em Edições anteriores.</Vazio>
                    )}
                    {extrasDaCarreira.map((p) => (
                      <LinhaDoExtra key={p.slug} p={p} selecionada={extraAtual?.slug === p.slug} onSelecionar={() => selecionarExtra(p.slug)} />
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <TituloComDica
                    id="dica-combos"
                    titulo="Combos de simulados"
                    dica="Pacotes com edições definidas, em um formato só. O conteúdo do combo fica registrado no momento da compra."
                    aberta={dica === "combos"}
                    onAlternar={() => setDica(dica === "combos" ? null : "combos")}
                  />
                  {/* Combos da API só de simulados (lib/combos.ts, 31/10/2026); o combo tem página e pagamento próprios. */}
                  {combosDaCarreira.length === 0 ? (
                    <Vazio>Ainda não temos combos de simulados para esta carreira. Os pacotes aparecem aqui assim que forem cadastrados.</Vazio>
                  ) : (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
                      {combosDaCarreira.map((c) => (
                        <CartaoCombo key={c.id} combo={c} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Painel do simulado extra selecionado */}
            {extraAtual && (
              <div ref={painel} className="scroll-mt-[120px] lg:sticky lg:top-[124px]">
                {/* key: trocar de extra volta ao formato inicial do novo. */}
                <PainelDoExtra key={extraAtual.slug} carreira={carreira} p={extraAtual} onComprar={(f) => comprarExtra(extraAtual, f)} />
              </div>
            )}

            {/* Painel da edição selecionada */}
            {modo === "presenciais" && atual && (
              <div ref={painel} className="scroll-mt-[120px] lg:sticky lg:top-[124px]">
                <PainelDaEdicao
                  carreira={carreira}
                  e={atual}
                  especiais={especiais}
                  formato={formato}
                  onFormato={setFormato}
                  onInscrever={() => inscreverPresencial(atual)}
                  onComprarFormato={(f) =>
                    comprar(
                      {
                        id: `simulado:${carreira.id}:${atual.numero}:${f}`,
                        tipo: "simulado",
                        nome: `${tituloDoSimulado(atual.numero, carreira.curto)} — ${ROTULO_DO_FORMATO[f].curto}`,
                        tag: f === "impresso" ? "Retirada no Quad" : undefined,
                        preco: precoDaEdicao(atual[f]?.preco ?? null, especialDaEdicao(especiais, atual, f)),
                        ...(especialDaEdicao(especiais, atual, f) && { precoDaVitrine: precoOuACadastrar(atual[f]?.preco ?? null) }),
                        simulado: { carreira: carreira.id, edicao: atual.numero, modalidade: f, sku: atual[f]!.sku },
                      },
                      validarCompra(carreiras, carreira.id, atual.numero, f),
                    )
                  }
                />
                {aviso && (
                  <p role="alert" className="mt-3 rounded-xl bg-[#FFF0D9] px-4 py-3 text-sm text-[#8A4B00]">
                    {aviso}
                  </p>
                )}
              </div>
            )}
          </div>
          </>
          )}
        </div>
      </section>
    </>
  );
}

function Campo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="bg-marinho-800 px-3.5 py-3">
      <div className="text-[11.5px] text-prata">{rotulo}</div>
      <div className="mt-0.5 font-display text-[15px] font-bold">{valor}</div>
    </div>
  );
}

function PainelDaEdicao({ carreira, e, especiais, formato, onFormato, onInscrever, onComprarFormato }: {
  carreira: Carreira;
  e: EdicaoComSituacao;
  especiais: LoteEspecial[] | null;
  formato: FormatoDeEstudo | null;
  onFormato: (f: FormatoDeEstudo) => void;
  onInscrever: () => void;
  onComprarFormato: (f: FormatoDeEstudo) => void;
}) {
  const presencial = e.st.temporal !== "realizado" && !!e.presencial;
  const formatos = formatosDa(e);
  const escolhido = formato ?? formatos.find((f) => f.oferta.disponivel)?.formato ?? null;
  const oferta = escolhido ? e[escolhido] : undefined;
  const podeComprar = !!oferta && oferta.disponivel && oferta.preco != null;
  const destaque = destaqueDa(carreira.id, e.numero);
  const especialPresencial = especialDaEdicao(especiais, e, "presencial");
  const especialDoFormato = especialDaEdicao(especiais, e, escolhido);

  return (
    <div className="rounded-[20px] bg-marinho-950 p-[clamp(22px,2.4vw,28px)] text-white shadow-[0_30px_60px_-30px_rgba(7,20,38,0.8)]">
      <div className="text-[13px] text-prata">{carreira.curto}</div>
      <h3 className="mb-2.5 mt-1 font-display text-[28px] font-extrabold tracking-[-0.03em]">{tituloDoSimulado(e.numero, carreira.curto)}</h3>
      {destaque && (
        <p className="mb-3.5 rounded-xl border border-laranja/60 bg-laranja/[0.14] p-3.5 text-sm leading-[1.45] text-white">
          <strong className="mb-0.5 block font-display text-[13px] font-extrabold uppercase tracking-[0.08em] text-laranja-suave">{destaque.selo}</strong>
          {destaque.texto}
        </p>
      )}
      {presencial ? (
        <>
          {e.st.confirmada && e.st.inscricao === "abertas" ? (
            <Selo tom="abertas">Inscrições abertas</Selo>
          ) : e.st.inscricao === "esgotado" ? (
            <Selo tom="esgotado">Esgotado</Selo>
          ) : e.st.confirmada && e.st.inscricao === "encerradas" ? (
            <Selo tom="esgotado">Inscrições encerradas</Selo>
          ) : (
            <Selo tom="breve">A confirmar</Selo>
          )}
          <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl">
            <Campo rotulo="Data" valor={e.data ? dataCurta(e.data) : "A definir"} />
            <Campo rotulo="Horário" valor={e.horario ?? "A definir"} />
            <Campo rotulo="Local" valor={e.local ?? "A definir"} />
            <Campo rotulo="Vagas" valor={e.presencial?.vagas != null ? `${e.presencial.vagasRestantes ?? e.presencial.vagas} de ${e.presencial.vagas}` : "A definir"} />
          </div>
          {/* Avisos fixos da aplicação presencial (14/11/2026). */}
          <ul className="mt-4 space-y-1.5 rounded-xl border border-amber-300/30 bg-amber-300/[0.08] p-3.5 text-sm leading-[1.45] text-[#F5E6C4]">
            <li>
              <strong className="font-semibold text-white">O portão fecha às 07:50.</strong>
            </li>
            <li>
              <strong className="font-semibold text-white">A prova começa às 08:00.</strong>
            </li>
          </ul>
          {e.st.inscricao === "encerradas" ? (
            <p className="mt-5 border-t border-white/[0.08] pt-5 text-sm text-prata">As inscrições desta edição foram encerradas.</p>
          ) : (
            <>
              <div className="mt-5 flex items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
                <span className="text-sm text-prata">Inscrição presencial</span>
                <span className="text-right font-display text-[22px] font-extrabold leading-tight">
                  <Riscado especial={especialPresencial} />
                  {precoDaEdicao(e.presencial?.preco ?? null, especialPresencial)}
                </span>
              </div>
              {especialPresencial && <SeloDoEspecial especial={especialPresencial} className="mt-2.5 justify-end" />}
              <button
                type="button"
                disabled={!e.st.vendePresencial}
                onClick={onInscrever}
                className="btn-q btn-q-azul mt-4 h-[52px] w-full text-base disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-prata disabled:shadow-none"
              >
                {e.st.vendePresencial ? "Inscrever-se" : e.st.inscricao === "esgotado" ? "Vagas esgotadas" : "Inscrições ainda não disponíveis"}
              </button>
              {e.st.vendePresencial && e.presencial?.vendaAte && prazoEmTexto(e.presencial.vendaAte) && (
                <p className="mt-3 text-sm font-semibold text-white">Inscrições até {prazoEmTexto(e.presencial.vendaAte)}</p>
              )}
              <p className="mt-3 text-[12.5px] text-prata-escura">
                {e.st.confirmada ? "Inscrição válida apenas para a aplicação presencial desta edição." : "As inscrições desta edição ainda não foram liberadas pela equipe."}
              </p>
            </>
          )}
        </>
      ) : (
        <>
          <Selo tom="estudo">Para estudo</Selo>
          <p className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.04] p-3.5 text-sm leading-[1.5] text-[#DCE4EF]">
            Esta edição já foi aplicada presencialmente, mas você ainda pode adquiri-la para testar seus conhecimentos.
          </p>
          {formatos.length === 0 ? (
            <p className="mt-4 text-sm text-prata">Nenhum formato de estudo cadastrado para esta edição.</p>
          ) : (
            <div role="radiogroup" aria-label="Formato" className="mt-4 flex flex-col gap-2">
              {formatos.map(({ formato: f, oferta: o }) => {
                const marcado = escolhido === f;
                return (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={marcado}
                    aria-disabled={!o.disponivel}
                    onClick={() => o.disponivel && onFormato(f)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors ${
                      marcado ? "border-[1.5px] border-azul-vivo bg-azul/[0.14]" : "border border-white/10"
                    } ${o.disponivel ? "" : "cursor-not-allowed opacity-45"}`}
                  >
                    <span className={`h-[18px] w-[18px] flex-none rounded-full ${marcado ? "border-[5px] border-azul-vivo bg-white" : "border-[1.5px] border-[#6B7C94]"}`} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-display text-[15px] font-bold">{ROTULO_DO_FORMATO[f].nome}</span>
                      <span className="text-xs text-prata">{o.disponivel ? ROTULO_DO_FORMATO[f].dica : "Indisponível no momento"}</span>
                    </span>
                    <span className="whitespace-nowrap font-display text-[13px] font-bold">{precoDaEdicao(o.preco, especialDaEdicao(especiais, e, f))}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="mt-5 flex items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
            <span className="text-sm text-prata">Total</span>
            <span className="text-right font-display text-[22px] font-extrabold leading-tight">
              <Riscado especial={especialDoFormato} />
              {precoDaEdicao(oferta?.preco ?? null, especialDoFormato)}
            </span>
          </div>
          {especialDoFormato && <SeloDoEspecial especial={especialDoFormato} className="mt-2.5 justify-end" />}
          <button
            type="button"
            disabled={!podeComprar}
            onClick={() => escolhido && onComprarFormato(escolhido)}
            className="btn-q btn-q-azul mt-4 h-[52px] w-full text-base disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-prata disabled:shadow-none"
          >
            {podeComprar ? "Adicionar ao carrinho" : "Ainda não disponível para compra"}
          </button>
          {/* O impresso não tem nota aqui (16/11/2026): a retirada já está no seletor do formato. */}
          {(escolhido === "pdf" || escolhido === "plataforma") && (
            <p className="mt-3 text-[12.5px] text-prata-escura">
              {escolhido === "pdf"
                ? "PDF: liberado para download após a confirmação da compra."
                : "Plataforma: acesso liberado após a confirmação da compra."}
            </p>
          )}
        </>
      )}
      <SugestoesDoProduto alvo={alvoDaEdicao(e, presencial ? "presencial" : escolhido)} esgotado={esgotadaNoFormato(e, presencial ? "presencial" : escolhido)} sobreEscuro className="mt-7 border-t border-white/[0.08] pt-6" />
    </div>
  );
}

// O alvo da edição na API, para as sugestões de venda (o mesmo de alvoDoItem): presencial e PDF são o simulado;
// o impresso é um item da loja, comprado como IMPRESSO.
function alvoDaEdicao(e: EdicaoComSituacao, modalidade: "presencial" | FormatoDeEstudo | null) {
  if (modalidade === "presencial") return e.presencial?.sku ? `SIMULADO:${e.presencial.sku}` : null;
  if (modalidade === "pdf") return e.pdf?.sku ? `SIMULADO:${e.pdf.sku}` : null;
  if (modalidade === "impresso") return e.impresso?.sku ? `ITEM:${e.impresso.sku}:IMPRESSO` : null;
  return null;
}

function esgotadaNoFormato(e: EdicaoComSituacao, modalidade: "presencial" | FormatoDeEstudo | null) {
  if (modalidade === "presencial") return e.st.inscricao === "esgotado";
  if (modalidade === "impresso") return e.impresso?.estoque != null && e.impresso.estoque <= 0;
  return false;
}

// O simulado extra selecionado: o formato (PDF ou impresso, cada um com o seu preço) e "Adicionar ao carrinho".
function PainelDoExtra({ carreira, p, onComprar }: { carreira: Carreira; p: Produto; onComprar: (f: FormatoDoMaterial) => void }) {
  const [formato, setFormato] = useState<FormatoDoMaterial>(formatoInicial(p));
  const oferta = ofertaDo(p, formato);
  const formatos = FORMATOS_DO_MATERIAL.filter((f) => ofertaDo(p, f));

  return (
    <div className="rounded-[20px] bg-marinho-950 p-[clamp(22px,2.4vw,28px)] text-white shadow-[0_30px_60px_-30px_rgba(7,20,38,0.8)]">
      <div className="text-[13px] text-prata">{carreira.curto}</div>
      <h3 className="mb-2.5 mt-1 font-display text-[28px] font-extrabold tracking-[-0.03em]">{p.nome}</h3>
      <Selo tom="estudo">Simulado extra</Selo>
      {/* O simulado extra não tem página própria: o texto inteiro, como foi digitado, fica aqui. */}
      {p.desc && <TextoDoProduto texto={p.desc} className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.04] p-3.5 text-sm leading-[1.5] text-[#DCE4EF]" />}
      <div role="radiogroup" aria-label="Formato" className="mt-4 flex flex-col gap-2">
        {formatos.map((f) => {
          const o = ofertaDo(p, f)!;
          const marcado = formato === f;
          const rotulo = ROTULO_DO_FORMATO[FORMATO_DO_EXTRA[f]];
          return (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={marcado}
              aria-disabled={!aVenda(o) || undefined}
              onClick={() => aVenda(o) && setFormato(f)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors ${
                marcado ? "border-[1.5px] border-azul-vivo bg-azul/[0.14]" : "border border-white/10"
              } ${aVenda(o) ? "" : "cursor-not-allowed opacity-45"}`}
            >
              <span className={`h-[18px] w-[18px] flex-none rounded-full ${marcado ? "border-[5px] border-azul-vivo bg-white" : "border-[1.5px] border-[#6B7C94]"}`} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-display text-[15px] font-bold">{rotulo.nome}</span>
                <span className="text-xs text-prata">{aVenda(o) ? rotulo.dica : rotuloDeIndisponivel(o)}</span>
              </span>
              <span className="whitespace-nowrap font-display text-[13px] font-bold">{o.preco}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
        <span className="text-sm text-prata">Total</span>
        <span className="text-right font-display text-[22px] font-extrabold leading-tight">{oferta?.preco ?? "—"}</span>
      </div>
      <button
        type="button"
        disabled={!aVenda(oferta)}
        onClick={() => onComprar(formato)}
        className="btn-q btn-q-azul mt-4 h-[52px] w-full text-base disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-prata disabled:shadow-none"
      >
        {aVenda(oferta) ? "Adicionar ao carrinho" : oferta ? rotuloDeIndisponivel(oferta) : "Ainda não disponível para compra"}
      </button>
      {formato === "digital" && <p className="mt-3 text-[12.5px] text-prata-escura">PDF: liberado para download após a confirmação da compra.</p>}
      <SugestoesDoProduto
        alvo={oferta?.idNaApi ? alvoEmTexto(alvoDaOferta(oferta, formato)) : null}
        esgotado={!!oferta && !aVenda(oferta) && !oferta.indisponivel}
        sobreEscuro
        className="mt-7 border-t border-white/[0.08] pt-6"
      />
    </div>
  );
}
