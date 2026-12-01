// Black Friday (27/11/2026): páginas que trocam o conteúdo de sempre pela página da campanha, no preto e laranja
// (components/blackfriday). Para voltar à página de sempre de uma área, basta trocar o valor dela para false: a página,
// o menu e o rodapé voltam às cores e ao conteúdo de antes.
// Desligadas em 01/12/2026, com o fim da Black: o site volta ao azul do Quad. As Mentorias voltaram à página de antes
// da campanha (app/mentorias/page.tsx), e o topo delas ao vinho (TOM_DAS_MENTORIAS, components/Navbar.tsx).
export const BLACK_FRIDAY = {
  // /produtos: a página da campanha no lugar do catálogo de materiais (components/materiais/CatalogoDeMateriais.tsx).
  materiais: false,
  // Home: o bloco da campanha (components/home/BlackFridayDaHome.tsx) no lugar das seções de Mentorias e de Materiais.
  home: false,
  // O site todo no laranja e preto da campanha (app/tema-black.css), no lugar do azul. false = volta ao azul.
  site: false,
};
