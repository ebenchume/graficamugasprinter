export type CategoryCode = 'rep' | 'pap' | 'per';
export type CategoryLabel = 'Reprografia' | 'Papelaria' | 'Personalizados';

export type OrderStatus =
  | 'received'
  | 'in_production'
  | 'finishing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod =
  | 'M-Pesa'
  | 'e-Mola'
  | 'Numerário'
  | 'Transferência'
  | 'A Combinar';

export type SalePaymentMethod = 'M-Pesa' | 'e-Mola' | 'Numerário' | 'Transferência';

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  TRACKING_PATTERN: /^MP-[A-Z0-9]{6,12}$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  PRODUCT_NAME_MAX: 100,
  PRODUCT_DESC_MAX: 320,
  UNIT_LABEL_MAX: 40,
  TURNAROUND_MAX: 60,
  IMAGE_URL_MAX: 240,
  CUSTOMER_NAME_MAX: 100,
  CUSTOMER_PHONE_MAX: 30,
  CUSTOMER_EMAIL_MAX: 160,
  SPECS_SUMMARY_MAX: 240,
  ORDER_NOTES_MAX: 400,
  STATUS_NOTE_MAX: 200,
  STATUS_LOG_MAX_ITEMS: 6,
  STATUS_LOG_ITEM_MAX: 120,
  SALE_CUSTOMER_MAX: 100,
  SALE_SUMMARY_MAX: 140,
} as const;

export const CATEGORY_MAP: Record<CategoryCode, CategoryLabel> = {
  rep: 'Reprografia',
  pap: 'Papelaria',
  per: 'Personalizados',
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; stepIndex: number; note: string; colorClass: string }
> = {
  received: {
    label: 'Pedido Recebido',
    stepIndex: 0,
    note: 'O seu pedido foi registado e aguarda confirmação da equipa em Muxúngue.',
    colorClass: 'text-[#14134A] border-[#14134A]/25 bg-[#14134A]/5',
  },
  in_production: {
    label: 'Em Produção',
    stepIndex: 1,
    note: 'A impressão ou preparação do material está em andamento.',
    colorClass: 'text-[#0284C7] border-[#0284C7]/30 bg-[#0284C7]/5',
  },
  finishing: {
    label: 'Acabamento',
    stepIndex: 2,
    note: 'Corte, encadernação, laminação ou controlo de qualidade final.',
    colorClass: 'text-[#D97706] border-[#D97706]/30 bg-[#D97706]/5',
  },
  ready: {
    label: 'Pronto para Levantamento',
    stepIndex: 3,
    note: 'Trabalho concluído! Pode levantar na Gráfica Muga’s Print (EN1, Muxúngue).',
    colorClass: 'text-[#16A34A] border-[#16A34A]/30 bg-[#16A34A]/5',
  },
  delivered: {
    label: 'Entregue',
    stepIndex: 4,
    note: 'Pedido levantado e concluído com sucesso. Obrigado pela preferência.',
    colorClass: 'text-[#15803D] border-[#15803D]/30 bg-[#15803D]/5',
  },
  cancelled: {
    label: 'Cancelado',
    stepIndex: -1,
    note: 'Pedido cancelado. Contacte o WhatsApp 864 353 166 para mais detalhes.',
    colorClass: 'text-[#DC2626] border-[#DC2626]/30 bg-[#DC2626]/5',
  },
};

export interface Product {
  id: string;
  name: string;
  category: CategoryCode;
  categoryLabel: CategoryLabel;
  description: string;
  unitPriceMzn: number;
  unitCostMzn: number;
  unitLabel: string;
  turnaroundLabel: string;
  imageUrl: string;
  minQty: number;
  stockQty: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Testimonial {
  id: string;
  authorName: string;
  authorRole: string;
  serviceUsed: string;
  rating: number;
  quote: string;
  featured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderRecord {
  id: string;
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  serviceId: string;
  serviceName: string;
  category: CategoryCode;
  quantity: number;
  specsSummary: string;
  unitPriceMzn: number;
  estimatedCostMzn: number;
  totalMzn: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  notes: string;
  source: 'web_quote' | 'admin_pos';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicTrackingRecord {
  trackingCode: string;
  orderId: string;
  serviceName: string;
  specsSummary: string;
  quantity: number;
  totalMzn: number;
  status: OrderStatus;
  estimatedReady: string;
  statusNote: string;
  statusLog: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SaleRecord {
  id: string;
  orderId: string;
  trackingCode: string;
  customerLabel: string;
  itemSummary: string;
  category: CategoryCode;
  quantity: number;
  revenueMzn: number;
  costMzn: number;
  profitMzn: number;
  paymentMethod: SalePaymentMethod;
  saleDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
