// Quando um evento acaba (pedido A-vir-site, 08/12/2026). A API não manda a data final do corujão: ele chega com o
// mesmo dia no início e no fim e a hora do fim ANTES da hora do início (23:00 → 06:00). A regra:
// - fim antes do início = vira a noite: acaba no dia seguinte, na hora do fim;
// - fim 00:00 = a meia-noite que fecha o dia: 00:00 do dia seguinte;
// - nos outros casos, acaba no dia do fim, na hora do fim.
// A página do evento, os dados para o Google e a área do aluno usam esta função, para nunca discordarem.

export type FimDoEvento = {
  // "2026-07-18"
  dia: string;
  // "06:00"
  hora: string;
  // Atravessa a madrugada (fim antes do início e diferente de 00:00): o que a tela chama de "(+1)".
  viraANoite: boolean;
};

const minutos = (hora: string) => {
  const [h, m] = hora.split(":");
  return Number(h) * 60 + Number(m ?? 0);
};

// "2026-07-17" + 1 dia = "2026-07-18" (conta no calendário, sem fuso).
function diaDepois(dia: string) {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
}

// `diaDoFim` é a data final que a API mandou (no corujão, igual à do início); sem ela, o dia do início.
export function fimDoEvento(diaDoInicio: string, horaInicio: string, horaFim: string, diaDoFim?: string | null): FimDoEvento {
  const inicio = diaDoInicio.slice(0, 10);
  const fim = (diaDoFim ?? diaDoInicio).slice(0, 10);
  const hora = horaFim.slice(0, 5);
  const meiaNoite = minutos(hora) === 0;
  const viraANoite = fim === inicio && !meiaNoite && minutos(hora) < minutos(horaInicio);
  const diaSeguinte = meiaNoite || viraANoite;
  return { dia: diaSeguinte ? diaDepois(fim) : fim, hora, viraANoite };
}

// O instante em Brasília (o Brasil não tem horário de verão desde 2019: sempre -03:00), como o resto do site.
export function noHorarioDeBrasilia(dia: string, hora: string) {
  return `${dia.slice(0, 10)}T${hora.slice(0, 5)}:00-03:00`;
}

// Um bloco da área do aluno ({data, inicio, fim}) já acabou? `agora` é passado pelos testes.
export function blocoTerminou(bloco: { data: string; inicio: string; fim: string }, agora: Date = new Date()) {
  const fim = fimDoEvento(bloco.data, bloco.inicio, bloco.fim);
  return new Date(noHorarioDeBrasilia(fim.dia, fim.hora)).getTime() <= agora.getTime();
}

// A atividade já aconteceu: o fim do último bloco passou (no corujão do dia 17, só às 06:00 do dia 18).
export function jaTerminou(quando: { data: string; inicio: string; fim: string }[], agora: Date = new Date()) {
  return quando.length > 0 && quando.every((b) => blocoTerminou(b, agora));
}
