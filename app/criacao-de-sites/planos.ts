export const projetos = [
  {
    id: "mini-site",
    nome: "Mini-site",
    preco: "697",
    resumo: "Reúna o que seus clientes procuram no link da bio.",
    itens: ["Sua marca, fotos e serviços", "Localização e horários", "Redes sociais e WhatsApp"],
    acao: "Quero um mini-site",
  },
  {
    id: "landing-page",
    nome: "Landing page",
    preco: "1.297",
    resumo: "Mostre sua oferta e facilite o contato de quem veio do anúncio.",
    itens: ["Textos, design e animações", "Formulário e WhatsApp", "SEO básico e medição de acessos"],
    acao: "Quero a landing page",
  },
  {
    id: "institucional",
    nome: "Site institucional",
    preco: "2.997",
    resumo: "Crie ou renove o site da sua empresa com até cinco páginas.",
    itens: ["Design e animações sob medida", "Portfólio, serviços e formulários", "SEO técnico e painel de audiência"],
    acao: "Criar ou renovar o site",
  },
  {
    id: "experiencia",
    nome: "Experiência digital",
    preco: "4.997",
    resumo: "Deixe o visitante explorar seu produto antes de falar com você.",
    itens: ["Animações ao rolar a página", "Galerias interativas", "Simuladores e integrações sob consulta"],
    acao: "Criar algo exclusivo",
  },
] as const;

export const mensalidades = [
  {
    id: "essencial",
    nome: "Essencial",
    preco: "49",
    resumo: "Hospedagem, certificado SSL e monitoramento do site.",
  },
  {
    id: "profissional",
    nome: "Profissional",
    preco: "99",
    resumo: "Inclui o Essencial, painel de audiência, histórico de visitas e pequenas alterações.",
  },
  {
    id: "performance",
    nome: "Performance",
    preco: "199",
    resumo: "Inclui o Profissional, relatório mensal e análise de conversão.",
  },
];

export function mensagemDoPlano(id?: string) {
  const projeto = projetos.find(item => item.id === id);
  if (projeto) return `Gostaria de um orçamento para o projeto de ${projeto.nome.toLowerCase()}.\n\n`;
  const mensal = mensalidades.find(item => item.id === id);
  if (mensal) return `Tenho interesse no acompanhamento mensal ${mensal.nome} para o meu site.\n\n`;
}
