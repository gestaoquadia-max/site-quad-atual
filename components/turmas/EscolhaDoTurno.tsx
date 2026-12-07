"use client";

import Link from "next/link";
import { idDoItem } from "@/lib/itens";
import { precoSemCentavosZerados } from "@/lib/format";
import { esgotada, horarioDoDia, NOME_DO_TURNO, precoCheioDaOferta, precoDaOferta, textoDoLote, type TurmaComTurnos } from "@/lib/turmas";
import AviseMePeloWhatsApp from "../AviseMePeloWhatsApp";
import { useCart } from "@/lib/cart";
import BotoesDeCompra from "../BotoesDeCompra";
import MatriculaGratuita from "./MatriculaGratuita";
import SugestoesDoProduto from "../sugestoes/SugestoesDoProduto";
import { precoDoEspecial, textoDosRestantes, textoDoValeAte, useEspecial } from "@/lib/especiais";

const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

// "2026-11-19" → "19 NOV 2026"
function data(iso: string) {
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia} ${MESES[Number(mes) - 1]} ${ano}`;
}

function meses(inicio: string, termino: string) {
  const n = Math.max(1, Math.round((Date.parse(termino) - Date.parse(inicio)) / 86_400_000 / 30.44));
  return n === 1 ? "1 mês" : `${n} meses`;
}

// Um botão do seletor de turno: o turno desta turma (atual) ou o link para a turma daquele turno; sem turma, null.
// destino = o nome da turma para onde o botão leva ("RONDESP 2").
export type OpcaoDeTurno = { nome: string; href: string | null; atual: boolean; destino: string | null };

const BOTAO_DO_TURNO =
  "inline-flex min-h-[46px] min-w-[96px] flex-col items-center justify-center rounded-[10px] border px-4 py-1.5 font-display text-[15px] font-bold leading-tight transition-colors";

// Seletor de turno, ficha (datas e horário), vagas, preço e compra. Cada turma tem um turno só e o seu próprio número
// (RONDESP 1 Manhã, RONDESP 2 Noite…): o seletor leva à página da turma do outro turno.
export default function EscolhaDoTurno({ turma, turnos }: { turma: TurmaComTurnos; turnos: OpcaoDeTurno[] }) {
  const oferta = turma.ofertas[0];
  const { addItem } = useCart();
  // O lote especial do aluno logado com direito (lib/especiais.ts): o preço dele, com o normal riscado.
  const especial = useEspecial(oferta.gratuita ? null : { tipo: "TURMA", id: oferta.id });
  const precoDaVitrine = precoDaOferta(oferta);
  const preco = especial ? precoDoEspecial(especial.precoEmCentavos) : precoDaVitrine;
  const precoCheio = especial
    ? especial.precoNormalEmCentavos > especial.precoEmCentavos
      ? precoDoEspecial(especial.precoNormalEmCentavos)
      : null
    : precoCheioDaOferta(oferta);
  // O lote em vigor, só enquanto é promocional (antes do último): o último já é o preço cheio.
  const vigente = oferta.lotes?.findIndex((l) => l.situacao === "VIGENTE") ?? -1;
  const loteAtual = oferta.lotes && vigente >= 0 && vigente < oferta.lotes.length - 1 ? oferta.lotes[vigente] : null;
  const lote = textoDoLote(oferta.lote);
  const semVagas = esgotada(oferta);
  const duracao = oferta.inicio && oferta.termino ? meses(oferta.inicio, oferta.termino) : null;
  const restantes = oferta.vagas ? oferta.vagas.total - oferta.vagas.ocupadas : null;
  const pct = oferta.vagas ? Math.round((oferta.vagas.ocupadas / oferta.vagas.total) * 100) : 0;
  const nomeDoTurno = oferta.turno ? NOME_DO_TURNO[oferta.turno] : null;

  const ficha = [
    oferta.inicio && { rotulo: "Início", valor: data(oferta.inicio) },
    oferta.termino && { rotulo: "Término", valor: data(oferta.termino) },
    duracao && { rotulo: "Duração", valor: duracao },
    oferta.horarios.length > 0 && { rotulo: "Horário", valor: horarioDoDia(oferta.horarios) },
  ].filter((f): f is { rotulo: string; valor: string } => Boolean(f));

  return (
    <>
      <div className="mt-7">
        <span id="rotulo-turno" className="text-[13px] font-semibold text-prata">
          Turno{nomeDoTurno && <span className="text-white"> · {nomeDoTurno}</span>}
        </span>
        <nav aria-labelledby="rotulo-turno" className="mt-2.5 flex flex-wrap gap-2">
          {turnos.map((t) =>
            t.atual ? (
              <span key={t.nome} aria-current="page" className={`${BOTAO_DO_TURNO} border-azul-palido bg-azul-palido text-marinho-950`}>
                {t.nome}
              </span>
            ) : t.href ? (
              <Link key={t.nome} href={t.href} className={`${BOTAO_DO_TURNO} border-white/20 bg-white/[0.04] text-white hover:border-azul-ceu hover:text-white`}>
                {t.nome}
                {t.destino && <span className="font-body text-[11px] font-medium text-prata">{t.destino}</span>}
              </Link>
            ) : (
              <span key={t.nome} className={`${BOTAO_DO_TURNO} cursor-not-allowed border-white/10 text-white/40`}>
                {t.nome}
                <span className="font-body text-[11px] font-medium">(Indisponível)</span>
              </span>
            ),
          )}
        </nav>
      </div>

      {ficha.length > 0 && (
        <ul className="mt-7 border-t border-white/10">
          {ficha.map((f) => (
            <li key={f.rotulo} className="flex min-h-[52px] items-center gap-3 border-b border-white/[0.08] text-[15.5px] text-[#DCE4EF]">
              <span className="h-1.5 w-1.5 flex-none rounded-[1px] bg-azul-vivo" />
              <span className="text-prata">{f.rotulo}:</span> {f.valor}
            </li>
          ))}
        </ul>
      )}

      {oferta.vagas && restantes !== null && (
        <div className="mt-6">
          <div className="mb-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-[13.5px] text-prata">
            <span>Vagas</span>
            <strong className={`font-semibold ${semVagas ? "text-[#F3A3B1]" : "text-white"}`}>
              {semVagas ? "Turma lotada" : restantes === 1 ? "Última vaga" : `${restantes} de ${oferta.vagas.total} disponíveis`}
            </strong>
          </div>
          <div
            className="flex h-2.5 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="Vagas preenchidas"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${oferta.vagas.ocupadas} de ${oferta.vagas.total} vagas preenchidas`}
          >
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#2F86FF,#6FAEFF)]" style={{ width: `${pct}%` }} />
          </div>
          {/* Só o lote em vigor, enquanto ele é promocional (antes do último): quantas vagas ainda saem neste preço. */}
          {/* Com o lote especial, a linha é a dele: só para este aluno, com o limite quando houver. */}
          {especial && !semVagas ? (
            <p className="mt-2.5 inline-flex items-center gap-2 text-[13px] font-semibold text-[#FFD27A]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#FFD27A]" />
              {[`${especial.rotulo} · só para você`, textoDosRestantes(especial.restantes)].filter(Boolean).join(" · ")}
            </p>
          ) : loteAtual && !semVagas && (
            <p className="mt-2.5 inline-flex items-center gap-2 text-[13px] font-semibold text-[#FFD27A]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#FFD27A]" />
              {loteAtual.rotulo} · {precoSemCentavosZerados(loteAtual.precoEmCentavos / 100)}:{" "}
              {loteAtual.restantes === 1 ? "resta 1 vaga neste preço" : `restam ${loteAtual.restantes} vagas neste preço`}
            </p>
          )}
        </div>
      )}

      {/* Preço promocional: o do último lote, riscado, quando o lote atual é mais barato. */}
      {precoCheio && preco && (
        <p className="mt-7 text-[15px] text-prata">
          De <s className="font-semibold">{precoCheio}</s> por
        </p>
      )}
      <div className={`${precoCheio && preco ? "mt-1" : "mt-7"} flex flex-wrap items-baseline gap-x-2 gap-y-2`}>
        {oferta.gratuita ? (
          <span className="font-display text-[clamp(40px,4.6vw,52px)] font-extrabold leading-none tracking-[-0.035em]">Gratuito</span>
        ) : preco ? (
          <>
            <span className="font-display text-lg font-bold text-prata">R$</span>
            <span className="font-display text-[clamp(44px,5vw,56px)] font-extrabold leading-none tracking-[-0.035em] [font-variant-numeric:tabular-nums]">
              {preco.replace(/^R\$\s?/, "")}
            </span>
          </>
        ) : (
          <span className="font-display text-[clamp(32px,4vw,40px)] font-extrabold">Valor a confirmar</span>
        )}
        {especial ? (
          <span className="ml-1 inline-flex items-center rounded-full bg-[#E3F3EA] px-[11px] py-[5px] text-[12.5px] font-semibold text-[#13774A]">{especial.rotulo}</span>
        ) : (
          lote && <span className="ml-1 inline-flex items-center rounded-full bg-[#FFF0D9] px-[11px] py-[5px] text-[12.5px] font-semibold text-[#8A4B00]">{lote}</span>
        )}
      </div>
      {especial && textoDoValeAte(especial.valeAte) && <p className="mt-2 text-[13px] font-semibold text-[#FFD27A]">{textoDoValeAte(especial.valeAte)}</p>}
      <p className="mt-2 text-[13px] text-prata">
        {oferta.gratuita ? "Turma gratuita · Matrícula direta pela sua conta" : "Valor fechado pela duração · Material didático incluso · Sem taxa de matrícula"}
      </p>

      <div className="mt-6 max-w-[420px]">
        {oferta.gratuita ? (
          <MatriculaGratuita turmaId={oferta.id} />
        ) : preco && !semVagas ? (
          <BotoesDeCompra
            adicionar={() =>
              addItem({
                id: idDoItem("turma", oferta.slug),
                tipo: "turma",
                nome: turma.nome,
                tag: [nomeDoTurno, turma.cargo, turma.concurso].filter(Boolean).join(" · "),
                preco,
                ...(especial && precoDaVitrine && { precoDaVitrine }),
                alvo: { atividade: { tipo: "TURMA", id: oferta.id } },
                // A imagem cadastrada na turma (a insígnia), vinda da API.
                imagem: oferta.imagemUrl ?? undefined,
              })
            }
          />
        ) : (
          <AviseMePeloWhatsApp
            assunto={`vaga na turma ${turma.nome}${nomeDoTurno ? ` (${nomeDoTurno})` : ""}`}
            rotulo="Lista de espera pelo WhatsApp"
            destaque
            className="h-14 w-full"
          />
        )}
        {!oferta.gratuita && <SugestoesDoProduto alvo={`TURMA:${oferta.id}`} esgotado={semVagas || !preco} sobreEscuro className="mt-8" />}
      </div>
    </>
  );
}
