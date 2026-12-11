import path from "node:path";
import { fileURLToPath } from "node:url";

const emDesenvolvimento = process.env.NODE_ENV === "development";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
const origemDaApi = API_URL ? new URL(API_URL).origin : "";

// Política de conteúdo (CSP): de onde o navegador aceita carregar scripts, imagens e chamadas (docs/seguranca.md, S10).
// Sem nonce, de propósito: o nonce obriga a gerar cada página a cada visita e acabaria com o cache das páginas.
// Por isso os scripts em linha do Next continuam liberados ('unsafe-inline'), mas nenhum script de outro site entra.
// Google Analytics (07/11/2026, lib/analytics.ts): o script vem de googletagmanager.com e os dados vão para
// *.google-analytics.com, *.analytics.google.com e www.google.com/g/collect (conferido no navegador em 07/11/2026).
// Google Ads (12/11/2026, na mesma tag): o script e os dados passam por googleadservices.com e *.doubleclick.net, e o
// remarketing abre um quadro invisível em td.doubleclick.net. *.doubleclick.net (e não só *.g.doubleclick.net) porque o
// Ads também envia para ad.doubleclick.net (conferido no navegador em 12/11/2026).
// Pixel da Meta (preparado em 12/11/2026; entra só com o consentimento de marketing): script em connect.facebook.net,
// envios e quadro em www.facebook.com.
const DOMINIOS_DO_ANALYTICS =
  "https://www.googletagmanager.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.google.com";
const DOMINIOS_DO_GOOGLE_ADS =
  "https://www.googleadservices.com https://googleads.g.doubleclick.net https://*.doubleclick.net https://www.google.com.br https://pagead2.googlesyndication.com";
const DOMINIOS_DA_META = "https://connect.facebook.net https://www.facebook.com";

const politicaDeConteudo = [
  "default-src 'self'",
  // 'unsafe-eval' só em desenvolvimento: o React usa eval para mostrar os erros. Em produção não precisa.
  // accounts.google.com: o botão "Entrar com o Google" (script, estilo e o quadro do botão).
  `script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.googletagmanager.com ${DOMINIOS_DO_GOOGLE_ADS} https://connect.facebook.net${emDesenvolvimento ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "frame-src https://accounts.google.com https://td.doubleclick.net https://www.googletagmanager.com https://www.facebook.com",
  // Imagens da API (S3) e fotos de aprovados vêm de outros endereços https.
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  // A API, a busca de endereço pelo CEP e a tokenização do cartão no Pagar.me (lib/pagarme.ts).
  ["connect-src 'self'", origemDaApi, "https://viacep.com.br", "https://api.pagar.me", "https://accounts.google.com", DOMINIOS_DO_ANALYTICS, DOMINIOS_DO_GOOGLE_ADS, DOMINIOS_DA_META].filter(Boolean).join(" "),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Só com a API em https: com a API local em http, forçar https quebraria as chamadas.
  ...(origemDaApi.startsWith("https://") ? ["upgrade-insecure-requests"] : []),
].join("; ");

const cabecalhosDeSeguranca = [
  { key: "Content-Security-Policy", value: politicaDeConteudo },
  // Impede o site de ser aberto dentro de outro (golpe de clique escondido). Repetido da CSP para navegadores antigos.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Outros sites recebem só o domínio de onde o visitante veio, nunca o endereço completo da página.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // O site não usa câmera, microfone, localização nem pagamento pelo navegador.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  // Obriga https por 2 anos depois da primeira visita (o navegador ignora em http). Sem includeSubDomains
  // até confirmar que todos os subdomínios de quadconcursos.com.br têm https.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

// A pasta deste projeto. Há outro package-lock.json numa pasta acima, e sem a raiz fixa o Next adotaria a de cima.
const RAIZ_DO_PROJETO = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // O pacote que a máquina da AWS roda (projeto terraform-site-quad): .next/standalone/server.js com o node_modules
  // mínimo, sem npm install na máquina. O job publicar do verificacao.yml junta .next/static e public e envia ao S3.
  output: "standalone",
  // A mesma raiz no build e no rastreio dos arquivos do standalone: com a de cima, o server.js sairia numa subpasta
  // do .next/standalone e a máquina recusaria o pacote.
  turbopack: { root: RAIZ_DO_PROJETO },
  outputFileTracingRoot: RAIZ_DO_PROJETO,
  // Na AWS quem comprime é o Caddy, na frente do Next (zstd e gzip); o Node não gasta CPU com isso.
  compress: false,
  // Ícones: carrega só os usados, não o pacote inteiro.
  experimental: { optimizePackageImports: ["@phosphor-icons/react"] },
  // Não anuncia que o site é feito em Next.js.
  poweredByHeader: false,
  // Fotos de turmas e eventos cadastradas na API ficam nos buckets S3 da AWS (ex.: api-quad-dev-imagens).
  images: {
    // 75 é o padrão; 90 nas fotos dos aprovados (components/aprovados/CarrosselDeAprovados.tsx), noturnas e já
    // comprimidas, que no 75 perdiam detalhe (pedido de 11/12/2026). Qualidade fora desta lista o Next recusa.
    qualities: [75, 90],
    remotePatterns: [{ protocol: "https", hostname: "*.s3.amazonaws.com", pathname: "/imagens/**" }],
  },
  async headers() {
    return [{ source: "/(.*)", headers: cabecalhosDeSeguranca }];
  },
  // Os cursos online viraram as Mentorias do Quad. O blog saiu do ar por enquanto (23/10/2026): os endereços dele
  // levam à página inicial, sem redirecionamento permanente, para o blog poder voltar (o código continua em
  // components/blog e os artigos em lib/data.ts; a página estava em app/blog, no histórico do git).
  async redirects() {
    return [
      { source: "/cursos", destination: "/mentorias", permanent: true },
      // A página /aprovados saiu em 11/11/2026: os aprovados ficam só na Home (seção #aprovados).
      { source: "/aprovados", destination: "/#aprovados", permanent: false },
      { source: "/blog", destination: "/", permanent: false },
      { source: "/blog/:slug*", destination: "/", permanent: false },
      // As páginas individuais dos professores saíram em 23/11/2026: os endereços antigos levam à lista.
      { source: "/professores/:slug", destination: "/professores", permanent: true },
    ];
  },
};

export default nextConfig;
