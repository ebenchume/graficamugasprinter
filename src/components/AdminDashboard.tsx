import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  LogIn,
  LogOut,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  CATEGORY_MAP,
  ORDER_STATUS_META,
  type CategoryCode,
  type OrderRecord,
  type OrderStatus,
  type Product,
  type SalePaymentMethod,
  type SaleRecord,
} from '../types.ts';
import {
  ADMIN_EMAILS,
  BUSINESS_INFO,
  DEFAULT_PRODUCTS,
  DEFAULT_TESTIMONIALS,
  SAMPLE_SEED_SALES,
  formatMzn,
  getRecentDateIso,
} from '../data/defaults.ts';
import {
  db,
  handleFirestoreError,
  loginWithGoogle,
  logoutAccount,
  OperationType,
} from '../firebase.ts';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  products: Product[];
  onRefreshPublicCatalog: () => Promise<void>;
  onBackToStore: () => void;
}

type AdminTab = 'finance' | 'orders' | 'products';
type PeriodFilter = '7d' | '30d' | 'all';

export function AdminDashboard({
  user,
  authReady,
  products,
  onRefreshPublicCatalog,
  onBackToStore,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('finance');
  const [period, setPeriod] = useState<PeriodFilter>('30d');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [alreadySeeded, setAlreadySeeded] = useState<boolean>(true);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string>('');

  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');

  // POS Sale modal state
  const [showSaleForm, setShowSaleForm] = useState(false);
  const [saleCustomer, setSaleCustomer] = useState('Cliente Balcão');
  const [saleItemSummary, setSaleItemSummary] = useState('');
  const [saleCategory, setSaleCategory] = useState<CategoryCode>('rep');
  const [saleQty, setSaleQty] = useState(1);
  const [saleRevenue, setSaleRevenue] = useState(100);
  const [saleCost, setSaleCost] = useState(40);
  const [salePayment, setSalePayment] = useState<SalePaymentMethod>('M-Pesa');
  const [saleDate, setSaleDate] = useState(getRecentDateIso(0));
  const [linkedOrderId, setLinkedOrderId] = useState('');
  const [linkedTrackingCode, setLinkedTrackingCode] = useState('');

  // Product modal state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<CategoryCode>('rep');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState(10);
  const [prodCost, setProdCost] = useState(4);
  const [prodUnit, setProdUnit] = useState('unidade');
  const [prodTurnaround, setProdTurnaround] = useState('30 minutos');
  const [prodImageUrl, setProdImageUrl] = useState('/images/asset_3.jpg');
  const [prodMinQty, setProdMinQty] = useState(1);
  const [prodStock, setProdStock] = useState(100);
  const [prodActive, setProdActive] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function verifyRole() {
      if (!authReady) return;
      if (!user || !user.emailVerified) {
        if (!cancelled) {
          setIsAuthorized(false);
          setCheckingRole(false);
        }
        return;
      }

      if (user.email && ADMIN_EMAILS.includes(user.email)) {
        if (!cancelled) {
          setIsAuthorized(true);
          setCheckingRole(false);
        }
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (!cancelled) {
          setIsAuthorized(adminSnap.exists());
          setCheckingRole(false);
        }
      } catch {
        if (!cancelled) {
          setIsAuthorized(false);
          setCheckingRole(false);
        }
      }
    }
    void verifyRole();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const loadAdminData = useCallback(async () => {
    if (!isAuthorized) return;
    setLoadingData(true);
    try {
      const [ordersSnap, salesSnap, prodsSnap, metaSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), orderBy('updatedAt', 'desc'), limit(60))),
        getDocs(query(collection(db, 'sales'), orderBy('saleDate', 'desc'), limit(100))),
        getDocs(query(collection(db, 'products'), limit(60))),
        getDoc(doc(db, 'appMeta', 'seed_v1')),
      ]);

      setOrders(
        ordersSnap.docs.map((d) => ({
          ...(d.data() as Omit<OrderRecord, 'id'>),
          id: d.id,
        })),
      );
      setSales(
        salesSnap.docs.map((d) => ({
          ...(d.data() as Omit<SaleRecord, 'id'>),
          id: d.id,
        })),
      );
      setAdminProducts(
        prodsSnap.docs.map((d) => ({
          ...(d.data() as Omit<Product, 'id'>),
          id: d.id,
        })),
      );
      setAlreadySeeded(metaSnap.exists() && Boolean(metaSnap.data()?.seeded));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders/sales');
    } finally {
      setLoadingData(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (isAuthorized) {
      void loadAdminData();
    }
  }, [isAuthorized, loadAdminData]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  };

  const handleSeedInitialData = async () => {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);

      for (const product of DEFAULT_PRODUCTS) {
        const ref = doc(db, 'products', product.id);
        batch.set(ref, {
          name: product.name,
          category: product.category,
          categoryLabel: product.categoryLabel,
          description: product.description,
          unitPriceMzn: product.unitPriceMzn,
          unitCostMzn: product.unitCostMzn,
          unitLabel: product.unitLabel,
          turnaroundLabel: product.turnaroundLabel,
          imageUrl: product.imageUrl,
          minQty: product.minQty,
          stockQty: product.stockQty,
          active: product.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const t of DEFAULT_TESTIMONIALS) {
        const ref = doc(db, 'testimonials', t.id);
        batch.set(ref, {
          authorName: t.authorName,
          authorRole: t.authorRole,
          serviceUsed: t.serviceUsed,
          rating: t.rating,
          quote: t.quote,
          featured: t.featured,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      SAMPLE_SEED_SALES.forEach((sale, index) => {
        const ref = doc(db, 'sales', `sale_seed_00${index + 1}`);
        batch.set(ref, {
          ...sale,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const sampleOrderId = 'ord_seed_active_01';
      const sampleTracking = 'MP-DEMO01';
      const existingTrack = await getDoc(doc(db, 'publicTracking', sampleTracking));
      if (!existingTrack.exists()) {
        batch.set(doc(db, 'orders', sampleOrderId), {
          trackingCode: sampleTracking,
          customerName: 'Escola Secundária de Muxúngue',
          customerPhone: '84 900 1122',
          customerEmail: '',
          serviceId: 'prod-encadernacao',
          serviceName: 'Encadernação Profissional',
          category: 'rep',
          quantity: 18,
          specsSummary: '18× (A4, Preto & Branco + Espiral)',
          unitPriceMzn: 75,
          estimatedCostMzn: 540,
          totalMzn: 1350,
          paymentMethod: 'M-Pesa',
          status: 'in_production',
          notes: 'Relatórios anuais para entrega amanhã às 10h.',
          source: 'admin_pos',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(doc(db, 'publicTracking', sampleTracking), {
          trackingCode: sampleTracking,
          orderId: sampleOrderId,
          serviceName: 'Encadernação Profissional',
          specsSummary: '18× (A4, Preto & Branco + Espiral)',
          quantity: 18,
          totalMzn: 1350,
          status: 'in_production',
          estimatedReady: 'Hoje às 16h00',
          statusNote: 'A impressão e encadernação estão em andamento na gráfica.',
          statusLog: [
            '09:15 · Pedido recebido (MP-DEMO01)',
            '10:00 · Em produção na bancada de encadernação',
          ],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(doc(db, 'appMeta', 'seed_v1'), {
        seeded: true,
        seededBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setAlreadySeeded(true);
      await Promise.all([loadAdminData(), onRefreshPublicCatalog()]);
      showToast('Dados iniciais da gráfica carregados na base de dados.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed_v1');
    } finally {
      setSeeding(false);
    }
  };

  const handleUpdateOrderStatus = async (order: OrderRecord, nextStatus: OrderStatus) => {
    const meta = ORDER_STATUS_META[nextStatus];
    const nowLabel = new Date().toLocaleString('pt-MZ', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    try {
      const trackingSnap = await getDoc(doc(db, 'publicTracking', order.trackingCode));
      const existingLog: string[] = trackingSnap.exists()
        ? (trackingSnap.data().statusLog as string[]) || []
        : [];
      const updatedLog = [...existingLog, `${nowLabel} · ${meta.label}`].slice(
        -BLUEPRINT_LIMITS.STATUS_LOG_MAX_ITEMS,
      );

      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (trackingSnap.exists()) {
        batch.update(doc(db, 'publicTracking', order.trackingCode), {
          status: nextStatus,
          statusNote: meta.note.slice(0, BLUEPRINT_LIMITS.STATUS_NOTE_MAX),
          statusLog: updatedLog,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setOrders((prev) =>
        prev.map((item) => (item.id === order.id ? { ...item, status: nextStatus } : item)),
      );
      showToast(`Pedido ${order.trackingCode} atualizado para "${meta.label}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const openSaleFromOrder = (order: OrderRecord) => {
    setLinkedOrderId(order.id);
    setLinkedTrackingCode(order.trackingCode);
    setSaleCustomer(order.customerName.slice(0, BLUEPRINT_LIMITS.SALE_CUSTOMER_MAX));
    setSaleItemSummary(
      `${order.serviceName} (${order.quantity}×)`.slice(0, BLUEPRINT_LIMITS.SALE_SUMMARY_MAX),
    );
    setSaleCategory(order.category);
    setSaleQty(order.quantity);
    setSaleRevenue(order.totalMzn);
    setSaleCost(order.estimatedCostMzn);
    setSalePayment(
      order.paymentMethod === 'A Combinar' ? 'Numerário' : order.paymentMethod,
    );
    setSaleDate(getRecentDateIso(0));
    setShowSaleForm(true);
  };

  const handleSaveSale = async (e: FormEvent) => {
    e.preventDefault();
    const saleId = `sale_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const cleanRev = Math.max(0, Number(saleRevenue) || 0);
    const cleanCost = Math.max(0, Number(saleCost) || 0);
    const cleanProfit = cleanRev - cleanCost;

    try {
      await setDoc(doc(db, 'sales', saleId), {
        orderId: linkedOrderId,
        trackingCode: linkedTrackingCode,
        customerLabel: saleCustomer.trim().slice(0, BLUEPRINT_LIMITS.SALE_CUSTOMER_MAX) || 'Cliente Balcão',
        itemSummary: saleItemSummary.trim().slice(0, BLUEPRINT_LIMITS.SALE_SUMMARY_MAX) || 'Venda Direta',
        category: saleCategory,
        quantity: Math.max(1, Math.round(saleQty) || 1),
        revenueMzn: cleanRev,
        costMzn: cleanCost,
        profitMzn: cleanProfit,
        paymentMethod: salePayment,
        saleDate: BLUEPRINT_LIMITS.DATE_PATTERN.test(saleDate) ? saleDate : getRecentDateIso(0),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setShowSaleForm(false);
      setLinkedOrderId('');
      setLinkedTrackingCode('');
      await loadAdminData();
      showToast('Venda registada nos relatórios financeiros.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `sales/${saleId}`);
    }
  };

  const openEditProduct = (product?: Product) => {
    if (product) {
      setEditingProductId(product.id);
      setProdName(product.name);
      setProdCategory(product.category);
      setProdDesc(product.description);
      setProdPrice(product.unitPriceMzn);
      setProdCost(product.unitCostMzn);
      setProdUnit(product.unitLabel);
      setProdTurnaround(product.turnaroundLabel);
      setProdImageUrl(product.imageUrl);
      setProdMinQty(product.minQty);
      setProdStock(product.stockQty);
      setProdActive(product.active);
    } else {
      setEditingProductId(null);
      setProdName('');
      setProdCategory('rep');
      setProdDesc('');
      setProdPrice(10);
      setProdCost(4);
      setProdUnit('unidade');
      setProdTurnaround('30 minutos');
      setProdImageUrl('/images/asset_3.jpg');
      setProdMinQty(1);
      setProdStock(100);
      setProdActive(true);
    }
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const id =
      editingProductId || `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const payload = {
      name: prodName.trim().slice(0, BLUEPRINT_LIMITS.PRODUCT_NAME_MAX),
      category: prodCategory,
      categoryLabel: CATEGORY_MAP[prodCategory],
      description: prodDesc.trim().slice(0, BLUEPRINT_LIMITS.PRODUCT_DESC_MAX),
      unitPriceMzn: Math.max(0, Number(prodPrice) || 0),
      unitCostMzn: Math.max(0, Number(prodCost) || 0),
      unitLabel: prodUnit.trim().slice(0, BLUEPRINT_LIMITS.UNIT_LABEL_MAX) || 'unidade',
      turnaroundLabel:
        prodTurnaround.trim().slice(0, BLUEPRINT_LIMITS.TURNAROUND_MAX) || 'No mesmo dia',
      imageUrl: prodImageUrl.trim().slice(0, BLUEPRINT_LIMITS.IMAGE_URL_MAX) || '/images/asset_3.jpg',
      minQty: Math.max(1, Math.round(prodMinQty) || 1),
      stockQty: Math.max(0, Math.round(prodStock) || 0),
      active: prodActive,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingProductId) {
        const ref = doc(db, 'products', editingProductId);
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          await updateDoc(ref, payload);
        } else {
          await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
        }
      } else {
        await setDoc(doc(db, 'products', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setShowProductForm(false);
      await Promise.all([loadAdminData(), onRefreshPublicCatalog()]);
      showToast(editingProductId ? 'Produto atualizado no catálogo.' : 'Novo produto adicionado.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
      await Promise.all([loadAdminData(), onRefreshPublicCatalog()]);
      showToast('Produto removido do catálogo.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  // Financial Metrics Calculations
  const filteredSales = useMemo(() => {
    if (period === 'all') return sales;
    const cutoffDays = period === '7d' ? 7 : 30;
    const cutoffIso = getRecentDateIso(cutoffDays);
    return sales.filter((s) => s.saleDate >= cutoffIso);
  }, [sales, period]);

  const financeMetrics = useMemo(() => {
    const totalRevenue = filteredSales.reduce((acc, s) => acc + s.revenueMzn, 0);
    const totalCost = filteredSales.reduce((acc, s) => acc + s.costMzn, 0);
    const totalProfit = filteredSales.reduce((acc, s) => acc + s.profitMzn, 0);
    const marginPct = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
    const avgTicket = filteredSales.length > 0 ? totalRevenue / filteredSales.length : 0;

    const byCategory = (['rep', 'pap', 'per'] as CategoryCode[]).map((cat) => {
      const rows = filteredSales.filter((s) => s.category === cat);
      const rev = rows.reduce((a, b) => a + b.revenueMzn, 0);
      const cost = rows.reduce((a, b) => a + b.costMzn, 0);
      const profit = rows.reduce((a, b) => a + b.profitMzn, 0);
      return {
        category: cat,
        label: CATEGORY_MAP[cat],
        count: rows.length,
        revenue: rev,
        cost,
        profit,
        sharePct: totalRevenue > 0 ? (rev / totalRevenue) * 100 : 0,
      };
    });

    const byPayment = (['M-Pesa', 'e-Mola', 'Numerário', 'Transferência'] as SalePaymentMethod[]).map(
      (method) => {
        const rows = filteredSales.filter((s) => s.paymentMethod === method);
        const rev = rows.reduce((a, b) => a + b.revenueMzn, 0);
        return {
          method,
          count: rows.length,
          revenue: rev,
        };
      },
    );

    const dailyMap = new Map<string, { date: string; revenue: number; profit: number }>();
    filteredSales.forEach((s) => {
      const prev = dailyMap.get(s.saleDate) || { date: s.saleDate, revenue: 0, profit: 0 };
      prev.revenue += s.revenueMzn;
      prev.profit += s.profitMzn;
      dailyMap.set(s.saleDate, prev);
    });
    const dailySeries = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-8);

    const pendingOrdersCount = orders.filter(
      (o) => o.status === 'received' || o.status === 'in_production' || o.status === 'finishing',
    ).length;

    return {
      totalRevenue,
      totalCost,
      totalProfit,
      marginPct,
      avgTicket,
      count: filteredSales.length,
      pendingOrdersCount,
      byCategory,
      byPayment,
      dailySeries,
    };
  }, [filteredSales, orders]);

  const handleExportCsv = () => {
    const headers = [
      'Data',
      'Cliente',
      'Descrição',
      'Categoria',
      'Quantidade',
      'Receita (MZN)',
      'Custo (MZN)',
      'Lucro (MZN)',
      'Pagamento',
      'Código Pedido',
    ];
    const rows = filteredSales.map((s) => [
      s.saleDate,
      `"${s.customerLabel.replace(/"/g, '""')}"`,
      `"${s.itemSummary.replace(/"/g, '""')}"`,
      CATEGORY_MAP[s.category],
      s.quantity,
      s.revenueMzn,
      s.costMzn,
      s.profitMzn,
      s.paymentMethod,
      s.trackingCode || '-',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-financeiro-mugas-${getRecentDateIso(0)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders
      .filter((o) => (orderStatusFilter === 'all' ? true : o.status === orderStatusFilter))
      .filter(
        (o) =>
          !q ||
          o.trackingCode.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.serviceName.toLowerCase().includes(q),
      );
  }, [orders, orderStatusFilter, orderSearch]);

  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-sm font-mono text-slate-500">A verificar sessão administrativa...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <img
              src={BUSINESS_INFO.logoUrl}
              alt={BUSINESS_INFO.name}
              className="w-10 h-10 object-contain rounded-full border border-slate-200 p-0.5"
            />
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#14134A]">
                Painel Administrativo
              </h1>
              <p className="text-xs text-slate-500">{BUSINESS_INFO.name}</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Aceda com a sua conta Google autorizada para gerir produtos, atualizar o estado dos
            pedidos de clientes, registar vendas ao balcão e consultar relatórios financeiros.
          </p>

          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-[#14134A] hover:bg-[#1e1c6b] text-white text-sm font-semibold cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Entrar com Google
          </button>

          <button
            type="button"
            onClick={onBackToStore}
            className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-500 hover:text-[#14134A] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar à página da gráfica
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
          <h1 className="font-display text-xl font-bold text-[#E11D2E]">Acesso Restrito</h1>
          <p className="text-sm text-slate-600">
            A conta <strong className="text-[#14134A]">{user.email}</strong> não possui permissão
            administrativa para gerir a {BUSINESS_INFO.name}.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void logoutAccount()}
              className="px-4 py-2.5 rounded-lg bg-[#14134A] text-white text-xs font-semibold cursor-pointer"
            >
              Trocar Conta
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Voltar à Loja
            </button>
          </div>
        </div>
      </div>
    );
  }

  const maxChartVal = Math.max(
    1000,
    ...financeMetrics.dailySeries.map((d) => d.revenue),
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:text-[#14134A] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Loja
            </button>
            <div className="truncate">
              <span className="font-display font-bold text-sm sm:text-base text-[#14134A]">
                Gestão Muga’s Print
              </span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2">
                / {user.email}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!alreadySeeded && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedInitialData}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2F8FD6] hover:bg-[#237ec2] text-white text-xs font-semibold cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? 'A carregar...' : 'Carregar Dados Iniciais'}
              </button>
            )}

            <button
              type="button"
              onClick={() => void loadAdminData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <button
              type="button"
              onClick={() => void logoutAccount()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:text-[#E11D2E] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {feedback && (
          <div className="px-4 py-3 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/30 text-sm font-medium text-[#15803D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('finance')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                tab === 'finance'
                  ? 'bg-[#14134A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Relatórios Financeiros
            </button>

            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                tab === 'orders'
                  ? 'bg-[#14134A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Receipt className="w-4 h-4" />
              Pedidos & Vendas ({orders.length})
            </button>

            <button
              type="button"
              onClick={() => setTab('products')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                tab === 'products'
                  ? 'bg-[#14134A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Package className="w-4 h-4" />
              Produtos & Preçário ({(adminProducts.length > 0 ? adminProducts : products).length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLinkedOrderId('');
                setLinkedTrackingCode('');
                setSaleCustomer('Cliente Balcão');
                setSaleItemSummary('');
                setShowSaleForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registar Venda Balcão
            </button>
          </div>
        </div>

        {/* TAB 1: FINANCIAL REPORTS */}
        {tab === 'finance' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {(
                  [
                    { key: '7d', label: 'Últimos 7 dias' },
                    { key: '30d', label: 'Últimos 30 dias' },
                    { key: 'all', label: 'Todo o período' },
                  ] as { key: PeriodFilter; label: string }[]
                ).map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPeriod(p.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      period === p.key
                        ? 'bg-[#14134A] text-white border-[#14134A]'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredSales.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-[#14134A] text-xs font-semibold text-[#14134A] disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar CSV
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Receita Total
                </p>
                <p className="mt-2 font-mono text-2xl font-extrabold text-[#14134A] tabular-nums">
                  {formatMzn(financeMetrics.totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {financeMetrics.count} transações registadas
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Custos de Produção
                </p>
                <p className="mt-2 font-mono text-2xl font-extrabold text-slate-800 tabular-nums">
                  {formatMzn(financeMetrics.totalCost)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Papel, tinteiros e insumos</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Lucro Líquido
                </p>
                <p className="mt-2 font-mono text-2xl font-extrabold text-[#16A34A] tabular-nums">
                  {formatMzn(financeMetrics.totalProfit)}
                </p>
                <p className="mt-1 text-xs font-mono text-[#16A34A] tabular-nums">
                  Margem média: {financeMetrics.marginPct.toFixed(1)}%
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Ticket Médio / Fila
                </p>
                <p className="mt-2 font-mono text-2xl font-extrabold text-[#E11D2E] tabular-nums">
                  {formatMzn(financeMetrics.avgTicket)}
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {financeMetrics.pendingOrdersCount} pedidos em produção
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-display font-bold text-base text-[#14134A]">
                      Evolução Diária: Receita vs Lucro
                    </h3>
                    <p className="text-xs text-slate-500">Valores em Meticais (MZN)</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <span className="w-2.5 h-2.5 bg-[#14134A] inline-block rounded-xs" />
                      Receita
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <span className="w-2.5 h-2.5 bg-[#16A34A] inline-block rounded-xs" />
                      Lucro
                    </span>
                  </div>
                </div>

                {financeMetrics.dailySeries.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                    Sem vendas registadas neste período.
                  </div>
                ) : (
                  <div className="w-full overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${Math.max(460, financeMetrics.dailySeries.length * 70)} 220`}
                      className="w-full h-56"
                      role="img"
                      aria-label="Gráfico de receita e lucro por dia"
                    >
                      {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                        const y = 180 - tick * 150;
                        return (
                          <g key={tick}>
                            <line
                              x1="0"
                              y1={y}
                              x2="100%"
                              y2={y}
                              stroke="#E2E8F0"
                              strokeDasharray="3 3"
                            />
                            <text
                              x="4"
                              y={y - 4}
                              fontSize="10"
                              fill="#64748B"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {Math.round(maxChartVal * tick)}
                            </text>
                          </g>
                        );
                      })}
                      {financeMetrics.dailySeries.map((point, idx) => {
                        const xBase = 52 + idx * 64;
                        const revH = Math.max(4, (point.revenue / maxChartVal) * 150);
                        const profH = Math.max(2, (Math.max(0, point.profit) / maxChartVal) * 150);
                        return (
                          <g key={point.date}>
                            <rect
                              x={xBase}
                              y={180 - revH}
                              width="18"
                              height={revH}
                              rx="3"
                              fill="#14134A"
                            />
                            <rect
                              x={xBase + 21}
                              y={180 - profH}
                              width="18"
                              height={profH}
                              rx="3"
                              fill="#16A34A"
                            />
                            <text
                              x={xBase + 19}
                              y="200"
                              textAnchor="middle"
                              fontSize="10"
                              fill="#475569"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {point.date.slice(5)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div>
                  <h3 className="font-display font-bold text-base text-[#14134A]">
                    Desempenho por Categoria
                  </h3>
                  <p className="text-xs text-slate-500">Participação na receita total</p>
                </div>

                <div className="space-y-4">
                  {financeMetrics.byCategory.map((cat) => (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#14134A]">
                          {cat.label} ({cat.count})
                        </span>
                        <span className="font-mono font-bold text-[#14134A] tabular-nums">
                          {formatMzn(cat.revenue)} · Lucro {formatMzn(cat.profit)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#14134A]"
                          style={{ width: `${Math.min(100, Math.max(2, cat.sharePct))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
                    Meios de Pagamento
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5">
                    {financeMetrics.byPayment.map((pay) => (
                      <div
                        key={pay.method}
                        className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200"
                      >
                        <p className="text-xs font-semibold text-slate-700">{pay.method}</p>
                        <p className="font-mono text-sm font-bold text-[#14134A] tabular-nums mt-0.5">
                          {formatMzn(pay.revenue)}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {pay.count} vendas
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#14134A]">
                  Registo Detalhado de Vendas
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {filteredSales.length} movimentos
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-mono uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Data</th>
                      <th className="py-3 px-4">Cliente</th>
                      <th className="py-3 px-4">Item / Serviço</th>
                      <th className="py-3 px-4">Pagamento</th>
                      <th className="py-3 px-4 text-right">Receita</th>
                      <th className="py-3 px-4 text-right">Custo</th>
                      <th className="py-3 px-4 text-right">Lucro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSales.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                          {s.saleDate}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#14134A]">
                          {s.customerLabel}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{s.itemSummary}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{s.paymentMethod}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                          {formatMzn(s.revenueMzn)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums">
                          {formatMzn(s.costMzn)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#16A34A] tabular-nums">
                          {formatMzn(s.profitMzn)}
                        </td>
                      </tr>
                    ))}
                    {filteredSales.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                          Nenhuma venda registada ainda. Clique em &ldquo;Registar Venda Balcão&rdquo; ou
                          carregue os dados iniciais.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS & TRACKING MANAGEMENT */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'all', label: 'Todos' },
                    { key: 'received', label: 'Recebidos' },
                    { key: 'in_production', label: 'Em Produção' },
                    { key: 'finishing', label: 'Acabamento' },
                    { key: 'ready', label: 'Prontos' },
                    { key: 'delivered', label: 'Entregues' },
                  ] as { key: 'all' | OrderStatus; label: string }[]
                ).map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setOrderStatusFilter(st.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      orderStatusFilter === st.key
                        ? 'bg-[#14134A] text-white border-[#14134A]'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Pesquisar código MP ou cliente..."
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-sm w-full sm:w-64 focus:outline-none focus:border-[#2F8FD6]"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-mono uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Código</th>
                      <th className="py-3 px-4">Cliente</th>
                      <th className="py-3 px-4">Serviço</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4">Estado (Rastreamento)</th>
                      <th className="py-3 px-4 text-right">Faturação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-mono text-xs font-bold text-[#14134A]">
                          {order.trackingCode}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#14134A]">{order.customerName}</p>
                          <p className="text-xs font-mono text-slate-500">{order.customerPhone}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-800">{order.serviceName}</p>
                          <p className="text-xs text-slate-500">{order.specsSummary}</p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#14134A] tabular-nums">
                          {order.totalMzn > 0 ? formatMzn(order.totalMzn) : 'Sob consulta'}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={order.status}
                            aria-label={`Estado do pedido ${order.trackingCode}`}
                            onChange={(e) =>
                              void handleUpdateOrderStatus(order, e.target.value as OrderStatus)
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-[#14134A]"
                          >
                            {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((statusKey) => (
                              <option key={statusKey} value={statusKey}>
                                {ORDER_STATUS_META[statusKey].label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openSaleFromOrder(order)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16A34A]/10 text-[#15803D] hover:bg-[#16A34A]/20 text-xs font-semibold cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Lançar Venda
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                          Nenhum pedido encontrado com este filtro.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PRODUCTS & PRICING CRUD */}
        {tab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600">
                As alterações feitas aqui refletem-se imediatamente no catálogo público e no
                Orçamento Rápido.
              </p>
              <button
                type="button"
                onClick={() => openEditProduct()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14134A] hover:bg-[#1e1c6b] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Novo Serviço / Produto
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-mono uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Produto / Serviço</th>
                      <th className="py-3 px-4">Categoria</th>
                      <th className="py-3 px-4 text-right">Preço Venda</th>
                      <th className="py-3 px-4 text-right">Custo Unit.</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(adminProducts.length > 0 ? adminProducts : products).map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#14134A]">{prod.name}</p>
                          <p className="text-xs text-slate-500">
                            Por {prod.unitLabel} · {prod.turnaroundLabel}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{prod.categoryLabel}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#14134A] tabular-nums">
                          {formatMzn(prod.unitPriceMzn)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums">
                          {formatMzn(prod.unitCostMzn)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                          {prod.stockQty}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          {prod.active ? (
                            <span className="text-[#16A34A]">Ativo</span>
                          ) : (
                            <span className="text-slate-400">Oculto</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditProduct(prod)}
                            className="px-3 py-1 rounded border border-slate-200 text-xs font-semibold text-[#14134A] hover:bg-slate-50 cursor-pointer"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(prod.id)}
                            aria-label={`Remover ${prod.name}`}
                            className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-[#E11D2E] cursor-pointer align-middle"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: NEW / LINKED POS SALE */}
      {showSaleForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSale}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display font-bold text-lg text-[#14134A]">
                Registar Venda Financeira
              </h3>
              <button
                type="button"
                onClick={() => setShowSaleForm(false)}
                className="text-xs font-semibold text-slate-500 hover:text-[#14134A] cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cliente / Entidade
                </label>
                <input
                  type="text"
                  required
                  value={saleCustomer}
                  onChange={(e) => setSaleCustomer(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Data</label>
                <input
                  type="date"
                  required
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Descrição do trabalho vendido
              </label>
              <input
                type="text"
                required
                value={saleItemSummary}
                onChange={(e) => setSaleItemSummary(e.target.value)}
                placeholder="Ex.: 80 Cópias A4 + Encadernação"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria</label>
                <select
                  value={saleCategory}
                  onChange={(e) => setSaleCategory(e.target.value as CategoryCode)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="rep">Reprografia</option>
                  <option value="pap">Papelaria</option>
                  <option value="per">Personalizados</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Qtd.</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={saleQty}
                  onChange={(e) => setSaleQty(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pagamento</label>
                <select
                  value={salePayment}
                  onChange={(e) => setSalePayment(e.target.value as SalePaymentMethod)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="M-Pesa">M-Pesa</option>
                  <option value="e-Mola">e-Mola</option>
                  <option value="Numerário">Numerário</option>
                  <option value="Transferência">Transferência</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Receita (MT)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={saleRevenue}
                  onChange={(e) => setSaleRevenue(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Custo Produção (MT)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={saleCost}
                  onChange={(e) => setSaleCost(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaleForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#E11D2E] text-white text-xs font-semibold cursor-pointer"
              >
                Guardar Venda
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD / EDIT PRODUCT */}
      {showProductForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display font-bold text-lg text-[#14134A]">
                {editingProductId ? 'Editar Serviço / Produto' : 'Novo Serviço / Produto'}
              </h3>
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="text-xs font-semibold text-slate-500 hover:text-[#14134A] cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome *</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria</label>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value as CategoryCode)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="rep">Reprografia</option>
                  <option value="pap">Papelaria</option>
                  <option value="per">Personalizados</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição *</label>
              <textarea
                rows={2}
                required
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preço (MT)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={prodPrice}
                  onChange={(e) => setProdPrice(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Custo (MT)</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={prodCost}
                  onChange={(e) => setProdCost(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stock</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={prodStock}
                  onChange={(e) => setProdStock(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unidade</label>
                <input
                  type="text"
                  required
                  value={prodUnit}
                  onChange={(e) => setProdUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prazo</label>
                <input
                  type="text"
                  required
                  value={prodTurnaround}
                  onChange={(e) => setProdTurnaround(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Qtd. Mín.</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={prodMinQty}
                  onChange={(e) => setProdMinQty(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Caminho da Imagem
                </label>
                <input
                  type="text"
                  value={prodImageUrl}
                  onChange={(e) => setProdImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>

              <label className="flex items-center gap-2 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodActive}
                  onChange={(e) => setProdActive(e.target.checked)}
                />
                <span className="text-xs font-semibold text-slate-700">
                  Visível na loja pública
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#14134A] text-white text-xs font-semibold cursor-pointer"
              >
                Guardar Produto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
