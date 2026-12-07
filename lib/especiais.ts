"use client";

// Lote especial (pedido A-esp-site de 04/12/2026): um preço só para quem já tem um produto do Quad (uma turma em que
// está ativo, um evento, um material…). A API decide quem tem direito e manda, para o aluno logado, a lista dos
// especiais dele em GET /api/loja/vitrine/especiais. Sem sessão ou sem direito, a lista é vazia, e o site mostra tudo
// como sempre: nem o preço, nem que o especial existe.
// As páginas continuam cacheadas e iguais para todo mundo: o especial nunca entra no HTML do servidor. Ele é lido aqui,
// no navegador, UMA vez por página (todos os cartões e a caixa de compra usam a mesma leitura), e jogado fora quando a
// sessão muda e depois de uma compra (é um por aluno: o comprado some da lista).
import { useEffect, useState } from "react";
import { assinarSessao, fetchAutenticado, temSessao } from "./auth";
import { precoSemCentavosZerados } from "./format";

// false tira o lote especial do site inteiro sem desfazer o resto (o checkout continua com o preço do servidor).
export const ESPECIAIS_NO_SITE = true;

export type TipoDoAlvoEspecial = "TURMA" | "EVENTO" | "SIMULADO" | "ITEM";
export type PlataformaDoEspecial = "IMPRESSO" | "DIGITAL";

// O contrato da API (pedido B-esp-api, seção 3.2): um por alvo.
export type LoteEspecial = {
  alvo: { tipo: TipoDoAlvoEspecial; id: string; plataforma: PlataformaDoEspecial | null };
  id: string;
  // "Preço de aluno"
  rotulo: string;
  // O especial, sem acréscimo de variação.
  precoEmCentavos: number;
  // O que o aluno pagaria sem ele.
  precoNormalEmCentavos: number;
  // ISO-8601 ou null (sem fim marcado).
  valeAte: string | null;
  // null = sem limite.
  restantes: number | null;
  // Já com o acréscimo de cada variação; [] sem variações.
  variacoes: { id: string; precoEmCentavos: number }[];
};

// O que uma caixa de compra ou um cartão quer saber.
export type AlvoProcurado = { tipo: TipoDoAlvoEspecial; id: string | null | undefined; plataforma?: PlataformaDoEspecial | null };

let leitura: Promise<LoteEspecial[]> | null = null;
// A sessão de quando a leitura foi feita: outra sessão (login, logout, troca de conta em outra aba) joga a leitura fora.
let sessaoDaLeitura: boolean | null = null;
const ouvintes = new Set<() => void>();
let assinada = false;

function avisar() {
  for (const f of ouvintes) f();
}

// Joga a leitura fora (troca de sessão, compra paga): quem estiver na tela lê de novo.
export function esquecerEspeciais() {
  leitura = null;
  sessaoDaLeitura = null;
  avisar();
}

function assinarUmaVez() {
  if (assinada || typeof window === "undefined") return;
  assinada = true;
  // assinarSessao também avisa ao voltar para a aba: só a troca de sessão de verdade joga a leitura fora.
  assinarSessao(() => {
    if (sessaoDaLeitura !== null && sessaoDaLeitura !== temSessao()) esquecerEspeciais();
  });
}

async function buscar(): Promise<LoteEspecial[]> {
  try {
    const res = await fetchAutenticado("/api/loja/vitrine/especiais", { cache: "no-store" });
    if (!res.ok) return [];
    const corpo = await res.json();
    return Array.isArray(corpo) ? corpo : [];
  } catch {
    // Rede fora, 5xx, sessão vencida: o preço normal fica na tela, nunca quebra a página.
    return [];
  }
}

// Os especiais do aluno: sem sessão, [] sem chamar a API; com sessão, uma chamada por página, para todos.
export function lerMeusEspeciais(): Promise<LoteEspecial[]> {
  if (!ESPECIAIS_NO_SITE) return Promise.resolve([]);
  assinarUmaVez();
  const sessao = temSessao();
  if (leitura && sessaoDaLeitura === sessao) return leitura;
  sessaoDaLeitura = sessao;
  leitura = sessao ? buscar() : Promise.resolve([]);
  return leitura;
}

// A lista do aluno; null enquanto carrega (aí a tela mostra o preço normal, sem "carregando").
export function useMeusEspeciais(): LoteEspecial[] | null {
  const [lista, setLista] = useState<LoteEspecial[] | null>(null);
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    const aoEsquecer = () => setVersao((v) => v + 1);
    ouvintes.add(aoEsquecer);
    return () => {
      ouvintes.delete(aoEsquecer);
    };
  }, []);
  useEffect(() => {
    let ativo = true;
    lerMeusEspeciais().then((l) => ativo && setLista(l));
    return () => {
      ativo = false;
    };
  }, [versao]);
  return lista;
}

// O especial de um alvo na lista: pelo tipo e pelo id e, no material, pela plataforma (o especial sem plataforma vale
// para as duas). Com variação: o preço dela; a variação que o especial não traz fica sem especial.
export type EspecialDoAlvo = {
  rotulo: string;
  precoEmCentavos: number;
  precoNormalEmCentavos: number;
  valeAte: string | null;
  restantes: number | null;
};

export function especialDo(lista: LoteEspecial[] | null, alvo: AlvoProcurado | null, variacaoId?: string | null): EspecialDoAlvo | null {
  if (!lista || !alvo?.id) return null;
  const e = lista.find(
    (l) => l.alvo.tipo === alvo.tipo && l.alvo.id === alvo.id && (!l.alvo.plataforma || !alvo.plataforma || l.alvo.plataforma === alvo.plataforma),
  );
  if (!e) return null;
  let preco = e.precoEmCentavos;
  if (variacaoId) {
    // O preço da variação vem pronto da API (com o acréscimo); sem ela na lista, sem especial (nunca o preço sem o
    // acréscimo numa variação que tem acréscimo).
    const v = e.variacoes.find((x) => x.id === variacaoId);
    if (!v) return null;
    preco = v.precoEmCentavos;
  }
  return { rotulo: e.rotulo, precoEmCentavos: preco, precoNormalEmCentavos: e.precoNormalEmCentavos, valeAte: e.valeAte, restantes: e.restantes };
}

export function useEspecial(alvo: AlvoProcurado | null, variacaoId?: string | null): EspecialDoAlvo | null {
  return especialDo(useMeusEspeciais(), alvo, variacaoId);
}

// O preço de um cartão com o especial do aluno, quando ele tem: o especial no lugar do preço, e o normal riscado no
// lugar do "preço cheio" do lote. Sem especial, os dois como vieram.
export function usePrecoDoCartao(alvo: AlvoProcurado | null, preco: string | null | undefined, precoCheio?: string | null) {
  const especial = useEspecial(preco ? alvo : null);
  if (!especial) return { preco, precoCheio: precoCheio ?? null, especial: null };
  const normal = especial.precoNormalEmCentavos > especial.precoEmCentavos ? precoDoEspecial(especial.precoNormalEmCentavos) : null;
  return { preco: precoDoEspecial(especial.precoEmCentavos), precoCheio: normal, especial };
}

// "R$ 89" / "R$ 89,90", como os outros preços do site.
export function precoDoEspecial(centavos: number) {
  return precoSemCentavosZerados(centavos / 100);
}

// "Vale até qui., 10/12, às 23h59" (horário de Brasília).
export function textoDoValeAte(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  const semana = partes.weekday.endsWith(".") ? partes.weekday : `${partes.weekday}.`;
  return `Vale até ${semana}, ${partes.day}/${partes.month}, às ${partes.hour}h${partes.minute}`;
}

// "Restam 3 neste preço" / "Resta 1 neste preço"; sem limite, null.
export function textoDosRestantes(restantes: number | null): string | null {
  if (restantes === null) return null;
  return restantes === 1 ? "Resta 1 neste preço" : `Restam ${restantes} neste preço`;
}
