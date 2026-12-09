import { expect, test } from "@playwright/test";
import { dadosDoEvento } from "../../lib/dados-estruturados";
import { blocoTerminou, fimDoEvento, jaTerminou } from "../../lib/fim-do-evento";
import { paraEvento, type AtividadeDaVitrine } from "../../lib/vitrine";

// O evento que vira a noite (pedido A-vir-site, 08/12/2026): o corujão das 23:00 às 06:00 do dia seguinte chega da
// API com o mesmo dia no início e no fim e a hora do fim antes da do início. Testes sem navegador: as funções direto.

function evento(horaInicio: string, horaFim: string): AtividadeDaVitrine {
  return {
    tipo: "EVENTO",
    id: "evento-de-teste",
    nome: "Corujão de teste",
    slug: "corujao-de-teste",
    imagemUrl: null,
    preco: 2000,
    vagas: 40,
    vendidas: 0,
    restantes: 40,
    lote: null,
    detalhe: { modalidade: "PRESENCIAL", especie: "EVENTO", inicio: "2026-07-17", fim: "2026-07-17", horaInicio, horaFim },
  } as AtividadeDaVitrine;
}

const horarioDa = (e: ReturnType<typeof paraEvento>) => e.detalhe?.specs.find((s) => s.label === "Horário")?.valor;
const em = (iso: string) => new Date(iso);

test.describe("fimDoEvento", () => {
  test("23:00–06:00 do dia 17 acaba no dia 18 às 06:00", () => {
    expect(fimDoEvento("2026-07-17", "23:00", "06:00")).toEqual({ dia: "2026-07-18", hora: "06:00", viraANoite: true });
  });
  test("22:00–00:00 acaba no dia 18 às 00:00 (a meia-noite que fecha o dia)", () => {
    expect(fimDoEvento("2026-07-17", "22:00", "00:00")).toEqual({ dia: "2026-07-18", hora: "00:00", viraANoite: false });
  });
  test("19:00–21:00 acaba no dia 17 às 21:00", () => {
    expect(fimDoEvento("2026-07-17", "19:00", "21:00")).toEqual({ dia: "2026-07-17", hora: "21:00", viraANoite: false });
  });
  test("a virada do mês e do ano e as horas com segundos da API", () => {
    expect(fimDoEvento("2026-12-31", "23:00:00", "06:00:00")).toEqual({ dia: "2027-01-01", hora: "06:00", viraANoite: true });
  });
});

test.describe("JSON-LD do evento", () => {
  test("corujão: endDate no dia seguinte, às 06:00", () => {
    const d = dadosDoEvento(paraEvento(evento("23:00:00", "06:00:00")));
    expect(d?.startDate).toBe("2026-07-17T23:00:00-03:00");
    expect(d?.endDate).toBe("2026-07-18T06:00:00-03:00");
  });
  test("até a meia-noite: endDate no dia 18 às 00:00", () => {
    const d = dadosDoEvento(paraEvento(evento("22:00:00", "00:00:00")));
    expect(d?.startDate).toBe("2026-07-17T22:00:00-03:00");
    expect(d?.endDate).toBe("2026-07-18T00:00:00-03:00");
  });
  test("evento comum: igual a antes", () => {
    const d = dadosDoEvento(paraEvento(evento("19:00:00", "21:00:00")));
    expect(d?.endDate).toBe("2026-07-17T21:00:00-03:00");
  });
});

test.describe("página do evento", () => {
  test("corujão: a data com os dois dias e o horário simples (pedido de 09/12/2026)", () => {
    const e = paraEvento(evento("23:00:00", "06:00:00"));
    expect(horarioDa(e)).toBe("23h–6h");
    expect(e.detalhe?.specs.find((s) => s.label === "Data")?.valor).toMatch(/^17–18 \S+$/);
    expect(e.desc).toBe("Evento · 17–18/07 · 23h–6h · Presencial");
  });
  test("corujão na virada do mês: as duas datas inteiras", () => {
    const a = evento("22:30:00", "06:00:00");
    a.detalhe = { ...a.detalhe, inicio: "2026-07-31", fim: "2026-07-31" };
    expect(paraEvento(a).desc).toBe("Evento · 31/07 – 01/08 · 22h30–6h · Presencial");
  });
  test("o preço cheio do lote (Painel) vai riscado na página do evento; sem ele, nada", () => {
    const a = evento("22:30:00", "06:00:00");
    a.lote = { ordem: 1, rotulo: "Lote único", preco: 3000, quantidade: 140, restantesNoLote: 140, total: 1, precoCheio: 4000 } as AtividadeDaVitrine["lote"];
    expect(paraEvento(a).precoCheio).toMatch(/^R\$\s40$/);
    expect(paraEvento(evento("22:30:00", "06:00:00")).precoCheio).toBeUndefined();
  });
  test("evento comum e evento até a meia-noite: como sempre", () => {
    expect(horarioDa(paraEvento(evento("19:00:00", "21:00:00")))).toBe("19h–21h");
    expect(paraEvento(evento("19:00:00", "21:00:00")).desc).toBe("Evento · 17/07 · 19h–21h · Presencial");
    expect(horarioDa(paraEvento(evento("22:00:00", "00:00:00")))).toBe("22h–0h");
    expect(paraEvento(evento("22:00:00", "00:00:00")).desc).toBe("Evento · 17/07 · 22h–0h · Presencial");
  });
});

test.describe("área do aluno", () => {
  const hoje = { data: "2026-07-17", inicio: "19:00:00", fim: "21:30:00" };
  const corujao = { data: "2026-07-17", inicio: "23:00:00", fim: "06:00:00" };

  test("às 22h de Brasília, o evento de hoje (até 23h) não terminou; antes a conta em UTC já era amanhã", () => {
    const ateAs23 = { data: "2026-07-17", inicio: "20:00:00", fim: "23:00:00" };
    expect(jaTerminou([ateAs23], em("2026-07-17T22:00:00-03:00"))).toBe(false);
    expect(jaTerminou([hoje], em("2026-07-17T22:00:00-03:00"))).toBe(true);
  });
  test("às 02h do dia 18 o corujão do dia 17 não terminou; às 06h01 terminou", () => {
    expect(jaTerminou([corujao], em("2026-07-18T02:00:00-03:00"))).toBe(false);
    expect(jaTerminou([corujao], em("2026-07-18T05:59:00-03:00"))).toBe(false);
    expect(jaTerminou([corujao], em("2026-07-18T06:01:00-03:00"))).toBe(true);
  });
  test("com vários blocos, só termina depois do último", () => {
    const dois = [hoje, { data: "2026-07-24", inicio: "19:00:00", fim: "21:30:00" }];
    expect(jaTerminou(dois, em("2026-07-20T12:00:00-03:00"))).toBe(false);
    expect(jaTerminou(dois, em("2026-07-24T21:31:00-03:00"))).toBe(true);
  });
  test("o painel: o bloco do corujão ainda conta como próximo na madrugada", () => {
    expect(blocoTerminou(corujao, em("2026-07-18T02:00:00-03:00"))).toBe(false);
  });
});
