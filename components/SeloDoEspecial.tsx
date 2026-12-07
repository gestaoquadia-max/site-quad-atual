import { textoDosRestantes, textoDoValeAte, type EspecialDoAlvo } from "@/lib/especiais";

// O selo do lote especial ("Preço de aluno"), com o prazo e o limite quando houver (lib/especiais.ts).
// compacto: só o selo, para os cartões. sobreClaro: o texto do prazo na cor do fundo claro.
export default function SeloDoEspecial({
  especial,
  compacto = false,
  sobreClaro = false,
  className = "",
}: {
  especial: EspecialDoAlvo;
  compacto?: boolean;
  sobreClaro?: boolean;
  className?: string;
}) {
  const detalhe = compacto ? "" : [textoDoValeAte(especial.valeAte), textoDosRestantes(especial.restantes)].filter(Boolean).join(" · ");
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] font-semibold ${sobreClaro ? "text-[#8A4B00]" : "text-[#FFD27A]"} ${className}`}>
      <span className={`inline-flex items-center rounded-full bg-[#E3F3EA] font-semibold text-[#13774A] ${compacto ? "px-2 py-[2px] text-[11px]" : "px-[11px] py-[4px] text-[12.5px]"}`}>
        {especial.rotulo}
      </span>
      {detalhe}
    </span>
  );
}
