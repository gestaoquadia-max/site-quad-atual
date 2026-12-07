"use client";

import { usePrecoDoCartao, type AlvoProcurado } from "@/lib/especiais";
import SeloDoEspecial from "./SeloDoEspecial";

// O preço de um cartão montado no servidor ("De R$ X por R$ Y"), com o lote especial do aluno logado com direito
// trocado no navegador (lib/especiais.ts). O que fica em volta (o parágrafo, a coluna) é do cartão.
// de: o texto do riscado ("De", ou "de" no meio da frase); classeDoDe: o "De R$ X por"; classeDoPreco: o preço.
export default function PrecoDoCartao({
  alvo,
  preco,
  precoCheio,
  de = "De",
  classeDoDe = "",
  classeDoPreco = "",
  sobreClaro = false,
}: {
  alvo: AlvoProcurado | null;
  preco: string;
  precoCheio?: string | null;
  de?: string;
  classeDoDe?: string;
  classeDoPreco?: string;
  sobreClaro?: boolean;
}) {
  const p = usePrecoDoCartao(alvo, preco, precoCheio);
  return (
    <>
      {p.precoCheio && (
        <span className={classeDoDe}>
          {de} <s>{p.precoCheio}</s> por{" "}
        </span>
      )}
      <b className={classeDoPreco}>{p.preco}</b>
      {p.especial && <SeloDoEspecial especial={p.especial} compacto sobreClaro={sobreClaro} className="ml-1.5" />}
    </>
  );
}
