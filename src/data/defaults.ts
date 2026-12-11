import type { Product, SaleRecord, Testimonial } from '../types.ts';

export const BUSINESS_INFO = {
  name: 'Gráfica Muga’s Print',
  shortName: 'Muga’s Print',
  manager: 'José Marcos José Mugadui',
  whatsappNumber: '258864353166',
  whatsappDisplay: '864 353 166',
  email: 'josemugadui9@gmail.com',
  address: 'Estrada Nacional N.º 1, 2.º Bairro, Muxúngue, Chibabava',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Mux%C3%BAngue%2C%20Chibabava%2C%20Mo%C3%A7ambique',
  hours: 'Seg–Sex: 07h30–17h30 · Sáb: 08h00–13h00',
  creditName: 'echpro, ei.',
  creditEmail: 'ebenchume@sapo.mz',
  logoUrl: '/images/asset_1.png',
  heroBadgeUrl: '/images/asset_2.png',
  footerLogoUrl: '/images/asset_12.png',
} as const;

export const ADMIN_EMAILS = ['ebenchume@gmail.com', 'josemugadui9@gmail.com'];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prod-copias',
    name: 'Cópias e Impressão',
    category: 'rep',
    categoryLabel: 'Reprografia',
    description:
      'Fotocópias rápidas e impressões a preto e branco ou a cores nos formatos A4 e A3.',
    unitPriceMzn: 5,
    unitCostMzn: 2,
    unitLabel: 'página',
    turnaroundLabel: 'Na hora (15 min)',
    imageUrl: '/images/asset_3.jpg',
    minQty: 1,
    stockQty: 5000,
    active: true,
  },
  {
    id: 'prod-encadernacao',
    name: 'Encadernação Profissional',
    category: 'rep',
    categoryLabel: 'Reprografia',
    description:
      'Acabamento em espiral com capa transparente e contracapa rígida para relatórios e trabalhos.',
    unitPriceMzn: 75,
    unitCostMzn: 30,
    unitLabel: 'unidade',
    turnaroundLabel: '30 minutos',
    imageUrl: '/images/asset_4.jpg',
    minQty: 1,
    stockQty: 350,
    active: true,
  },
  {
    id: 'prod-laminacao',
    name: 'Laminação e Plastificação',
    category: 'rep',
    categoryLabel: 'Reprografia',
    description:
      'Proteção térmica durável para documentos, certificados e cartões nos formatos A3, A4, A5 e A6.',
    unitPriceMzn: 40,
    unitCostMzn: 14,
    unitLabel: 'folha',
    turnaroundLabel: '15 minutos',
    imageUrl: '/images/asset_5.jpg',
    minQty: 1,
    stockQty: 800,
    active: true,
  },
  {
    id: 'prod-foto-passe',
    name: 'Foto Meio Corpo',
    category: 'rep',
    categoryLabel: 'Reprografia',
    description:
      'Fotografias de identificação com impressão imediata para documentos e candidaturas.',
    unitPriceMzn: 100,
    unitCostMzn: 25,
    unitLabel: 'conjunto (4 fotos)',
    turnaroundLabel: '10 minutos',
    imageUrl: '/images/asset_6.jpg',
    minQty: 1,
    stockQty: 600,
    active: true,
  },
  {
    id: 'prod-material-escolar',
    name: 'Material Escolar',
    category: 'pap',
    categoryLabel: 'Papelaria',
    description:
      'Cadernos, canetas, lápis, resmas A4, pastas de arquivo e artigos essenciais para estudantes.',
    unitPriceMzn: 65,
    unitCostMzn: 38,
    unitLabel: 'kit / unidade',
    turnaroundLabel: 'Disponível em loja',
    imageUrl: '/images/asset_7.jpg',
    minQty: 1,
    stockQty: 420,
    active: true,
  },
  {
    id: 'prod-envelopes',
    name: 'Envelopes Diversos',
    category: 'pap',
    categoryLabel: 'Papelaria',
    description:
      'Envelopes A4 caqui reforçados e formatos variados para correspondência e processos.',
    unitPriceMzn: 15,
    unitCostMzn: 6,
    unitLabel: 'unidade',
    turnaroundLabel: 'Disponível em loja',
    imageUrl: '/images/asset_8.jpg',
    minQty: 1,
    stockQty: 1200,
    active: true,
  },
  {
    id: 'prod-convites',
    name: 'Criação de Convites',
    category: 'per',
    categoryLabel: 'Personalizados',
    description:
      'Design personalizado e impressão em cartolina fina para casamentos, aniversários e cerimónias.',
    unitPriceMzn: 45,
    unitCostMzn: 18,
    unitLabel: 'convite',
    turnaroundLabel: '24 horas',
    imageUrl: '/images/asset_9.jpg',
    minQty: 10,
    stockQty: 900,
    active: true,
  },
  {
    id: 'prod-crachas',
    name: 'Crachás com Cordão',
    category: 'per',
    categoryLabel: 'Personalizados',
    description:
      'Identificação profissional personalizada para colaboradores de empresas, escolas e eventos.',
    unitPriceMzn: 150,
    unitCostMzn: 60,
    unitLabel: 'unidade',
    turnaroundLabel: '24 horas',
    imageUrl: '/images/asset_10.jpg',
    minQty: 5,
    stockQty: 300,
    active: true,
  },
  {
    id: 'prod-cartoes-visita',
    name: 'Cartões de Visita',
    category: 'per',
    categoryLabel: 'Personalizados',
    description:
      'Cartões comerciais em papel couché 300g com corte preciso e grafismo exclusivo.',
    unitPriceMzn: 8,
    unitCostMzn: 3,
    unitLabel: 'cartão',
    turnaroundLabel: '24 horas',
    imageUrl: '/images/asset_11.jpg',
    minQty: 50,
    stockQty: 2500,
    active: true,
  },
];

export const DEFAULT_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-escola-muxungue',
    authorName: 'Prof. Armando Sitoe',
    authorRole: 'Coordenação Pedagógica · Muxúngue',
    serviceUsed: '450 Cópias A4 e Encadernação',
    rating: 5,
    quote:
      'Enviámos os ficheiros de manhã pelo WhatsApp e no início da tarde todas as provas estavam impressas e encadernadas sem falhas.',
    featured: true,
  },
  {
    id: 'test-casamento-nhantumbo',
    authorName: 'Beatriz & Samuel Nhantumbo',
    authorRole: 'Clientes Particulares · 2.º Bairro, Muxúngue',
    serviceUsed: '120 Convites de Casamento',
    rating: 5,
    quote:
      'Ajudaram na escolha do papel e ajustaram a arte no mesmo dia. O acabamento ficou impecável e dentro do orçamento planeado.',
    featured: true,
  },
  {
    id: 'test-associacao-chibabava',
    authorName: 'Helena Mabuie',
    authorRole: 'Gestora Administrativa · Chibabava',
    serviceUsed: '40 Crachás com Cordão e Envelopes',
    rating: 5,
    quote:
      'Conseguimos produção local em 24 horas e pagamento rápido por M-Pesa, sem precisar deslocar equipa para fora do distrito.',
    featured: true,
  },
  {
    id: 'test-comercial-macamo',
    authorName: 'Elias Macamo',
    authorRole: 'Comercial Macamo · Estrada Nacional N.º 1',
    serviceUsed: 'Cartões de Visita e Laminação',
    rating: 5,
    quote:
      'Atendimento atencioso, cores vivas nos cartões da empresa e cumprimento pontual do prazo combinado.',
    featured: true,
  },
];

export function getRecentDateIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const SAMPLE_SEED_SALES: Omit<SaleRecord, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    orderId: 'ord-seed-001',
    trackingCode: 'MP-SEED01',
    customerLabel: 'Escola Secundária local',
    itemSummary: 'Cópias e Impressão A4 (600 págs)',
    category: 'rep',
    quantity: 600,
    revenueMzn: 2550,
    costMzn: 1100,
    profitMzn: 1450,
    paymentMethod: 'Transferência',
    saleDate: getRecentDateIso(6),
  },
  {
    orderId: 'ord-seed-002',
    trackingCode: 'MP-SEED02',
    customerLabel: 'Beatriz & Samuel Nhantumbo',
    itemSummary: 'Criação de Convites (120 unid.)',
    category: 'per',
    quantity: 120,
    revenueMzn: 4950,
    costMzn: 2100,
    profitMzn: 2850,
    paymentMethod: 'M-Pesa',
    saleDate: getRecentDateIso(5),
  },
  {
    orderId: 'ord-seed-003',
    trackingCode: 'MP-SEED03',
    customerLabel: 'Associação Comunitária Chibabava',
    itemSummary: 'Crachás com Cordão (40 unid.)',
    category: 'per',
    quantity: 40,
    revenueMzn: 5600,
    costMzn: 2400,
    profitMzn: 3200,
    paymentMethod: 'M-Pesa',
    saleDate: getRecentDateIso(4),
  },
  {
    orderId: 'ord-seed-004',
    trackingCode: 'MP-SEED04',
    customerLabel: 'Balcão 2.º Bairro',
    itemSummary: 'Material Escolar e Envelopes A4',
    category: 'pap',
    quantity: 35,
    revenueMzn: 1480,
    costMzn: 820,
    profitMzn: 660,
    paymentMethod: 'Numerário',
    saleDate: getRecentDateIso(3),
  },
  {
    orderId: 'ord-seed-005',
    trackingCode: 'MP-SEED05',
    customerLabel: 'Grupo de Estudantes Muxúngue',
    itemSummary: 'Encadernação e Laminação (24 unid.)',
    category: 'rep',
    quantity: 24,
    revenueMzn: 1620,
    costMzn: 660,
    profitMzn: 960,
    paymentMethod: 'e-Mola',
    saleDate: getRecentDateIso(1),
  },
  {
    orderId: 'ord-seed-006',
    trackingCode: 'MP-SEED06',
    customerLabel: 'Comercial Macamo',
    itemSummary: 'Cartões de Visita 300g (200 unid.)',
    category: 'per',
    quantity: 200,
    revenueMzn: 1360,
    costMzn: 600,
    profitMzn: 760,
    paymentMethod: 'M-Pesa',
    saleDate: getRecentDateIso(0),
  },
];

export function formatMzn(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat('pt-MZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(safe))} MT`;
}

export function buildWhatsappUrl(message: string): string {
  return `https://wa.me/${BUSINESS_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function generateTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `MP-${suffix}`;
}
