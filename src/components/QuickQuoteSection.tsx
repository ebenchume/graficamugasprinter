import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  Minus,
  PackageSearch,
  Plus,
  Send,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  type PaymentMethod,
  type Product,
} from '../types.ts';
import {
  buildWhatsappUrl,
  generateTrackingCode,
} from '../data/defaults.ts';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';

interface QuickQuoteSectionProps {
  products: Product[];
  selectedProductId: string;
  onSelectProductId: (id: string) => void;
  onOrderCreated: (trackingCode: string) => void;
}

type PrintMode = 'bw' | 'color';
type FormatOption = 'A4' | 'A3' | 'Especial';
type UrgencyMode = 'normal' | 'express';

export function QuickQuoteSection({
  products,
  selectedProductId,
  onSelectProductId,
  onOrderCreated,
}: QuickQuoteSectionProps) {
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const currentProduct = useMemo(() => {
    return (
      activeProducts.find((p) => p.id === selectedProductId) ||
      activeProducts[0] ||
      null
    );
  }, [activeProducts, selectedProductId]);

  // Interactive Copies & Binding Estimator state
  const [useBatchCalc, setUseBatchCalc] = useState<boolean>(true);
  const [pagesPerDoc, setPagesPerDoc] = useState<number>(20);
  const [copiesCount, setCopiesCount] = useState<number>(5);
  const [doubleSided, setDoubleSided] = useState<boolean>(true);
  const [includeBinding, setIncludeBinding] = useState<boolean>(true);
  const [bindingsCount, setBindingsCount] = useState<number>(5);
  const [laminateCovers, setLaminateCovers] = useState<boolean>(false);

  // Standard quote state
  const [quantity, setQuantity] = useState<number>(100);
  const [printMode, setPrintMode] = useState<PrintMode>('bw');
  const [formatOption, setFormatOption] = useState<FormatOption>('A4');
  const [withFinishing, setWithFinishing] = useState<boolean>(true);
  const [urgency, setUrgency] = useState<UrgencyMode>('normal');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('M-Pesa');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<{
    trackingCode: string;
    serviceName: string;
    specsSummary: string;
    estimatedReady: string;
    whatsappUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [calcAppliedFlash, setCalcAppliedFlash] = useState(false);

  const calcResult = useMemo(() => {
    const safePages = Math.max(1, Math.min(2000, Math.round(pagesPerDoc || 1)));
    const safeCopies = Math.max(1, Math.min(5000, Math.round(copiesCount || 1)));
    const sheetsPerDoc = doubleSided ? Math.ceil(safePages / 2) : safePages;
    const totalPrintedPages = safePages * safeCopies;
    const totalSheets = sheetsPerDoc * safeCopies;
    const safeBindings = includeBinding
      ? Math.max(1, Math.min(safeCopies, Math.round(bindingsCount || safeCopies)))
      : 0;

    let spiralSpec = 'Sem encadernação';
    if (safeBindings > 0) {
      if (sheetsPerDoc <= 40) {
        spiralSpec = 'Espiral Fina (6–8 mm)';
      } else if (sheetsPerDoc <= 100) {
        spiralSpec = 'Espiral Média (12–16 mm)';
      } else if (sheetsPerDoc <= 220) {
        spiralSpec = 'Espiral Grossa (20–28 mm)';
      } else {
        spiralSpec = 'Dividir em 2 volumes';
      }
    }

    const printMinutes = Math.ceil(totalPrintedPages / 35);
    const bindingMinutes = safeBindings * 2;
    const totalMinutes = Math.max(10, printMinutes + bindingMinutes);
    const estimatedDuration =
      totalMinutes < 60
        ? `~${totalMinutes} min`
        : totalMinutes < 180
          ? `~${Math.ceil(totalMinutes / 30) * 0.5} h`
          : 'Mesmo dia / 24h';

    return {
      safePages,
      safeCopies,
      sheetsPerDoc,
      totalPrintedPages,
      totalSheets,
      safeBindings,
      spiralSpec,
      estimatedDuration,
    };
  }, [pagesPerDoc, copiesCount, doubleSided, includeBinding, bindingsCount]);

  useEffect(() => {
    if (currentProduct && quantity < currentProduct.minQty) {
      setQuantity(currentProduct.minQty);
    }
  }, [currentProduct, quantity]);

  const handleApplyCalculator = () => {
    setQuantity(calcResult.totalPrintedPages);
    setWithFinishing(calcResult.safeBindings > 0 || laminateCovers);
    setUseBatchCalc(true);

    const copiesProduct = activeProducts.find((p) => p.id === 'prod-copias');
    if (copiesProduct) {
      onSelectProductId(copiesProduct.id);
    }

    setCalcAppliedFlash(true);
    setTimeout(() => setCalcAppliedFlash(false), 2000);
  };

  const quoteSummary = useMemo(() => {
    if (!currentProduct) {
      return {
        safeQty: 1,
        estimatedReady: 'No mesmo dia',
        specsSummary: '',
      };
    }

    const safeQty = useBatchCalc
      ? Math.max(1, Math.min(100000, calcResult.totalPrintedPages))
      : Math.max(currentProduct.minQty, Math.min(100000, Math.round(quantity || 1)));

    const modeLabel =
      currentProduct.category === 'rep'
        ? printMode === 'color'
          ? 'Cores'
          : 'Preto & Branco'
        : 'Padrão';

    const batchPart = useBatchCalc
      ? `${calcResult.safePages} pág × ${calcResult.safeCopies} ex (${
          doubleSided ? 'Frente/Verso' : 'Só Frente'
        })`
      : `${safeQty}×`;

    const bindingPart =
      useBatchCalc && calcResult.safeBindings > 0
        ? ` + ${calcResult.safeBindings} encadernações (${calcResult.spiralSpec})`
        : withFinishing
          ? ' + Acabamento reforçado'
          : '';

    const coverPart = useBatchCalc && laminateCovers ? ' + Capas plastificadas' : '';
    const urgencyLabel = urgency === 'express' ? ' · Expresso' : '';

    const specsSummary = `${batchPart}, ${formatOption}, ${modeLabel}${bindingPart}${coverPart}${urgencyLabel}`.slice(
      0,
      BLUEPRINT_LIMITS.SPECS_SUMMARY_MAX,
    );

    const estimatedReady =
      urgency === 'express'
        ? 'Hoje (atendimento prioritário)'
        : useBatchCalc
          ? calcResult.estimatedDuration
          : currentProduct.turnaroundLabel;

    return {
      safeQty,
      estimatedReady,
      specsSummary,
    };
  }, [
    currentProduct,
    useBatchCalc,
    calcResult,
    quantity,
    printMode,
    doubleSided,
    withFinishing,
    laminateCovers,
    urgency,
    formatOption,
  ]);

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!currentProduct) {
      setFormError('Selecione um serviço antes de enviar o pedido.');
      return;
    }

    const cleanName = customerName.trim().slice(0, BLUEPRINT_LIMITS.CUSTOMER_NAME_MAX);
    const cleanPhone = customerPhone.trim().slice(0, BLUEPRINT_LIMITS.CUSTOMER_PHONE_MAX);
    const cleanEmail = customerEmail.trim().slice(0, BLUEPRINT_LIMITS.CUSTOMER_EMAIL_MAX);
    const cleanNotes = notes.trim().slice(0, BLUEPRINT_LIMITS.ORDER_NOTES_MAX);

    if (cleanName.length < 2) {
      setFormError('Por favor indique o seu nome (mínimo 2 caracteres).');
      return;
    }
    if (cleanPhone.length < 6) {
      setFormError('Por favor indique um número de telefone ou WhatsApp válido.');
      return;
    }

    const safeQty = quoteSummary.safeQty;
    const safeServiceId = BLUEPRINT_LIMITS.ID_PATTERN.test(currentProduct.id)
      ? currentProduct.id
      : 'custom-service';
    const trackingCode = generateTrackingCode();
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const nowLabel = new Date().toLocaleString('pt-MZ', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    setSubmitting(true);
    try {
      const batch = writeBatch(db);
      const orderRef = doc(db, 'orders', orderId);
      const trackingRef = doc(db, 'publicTracking', trackingCode);

      batch.set(orderRef, {
        trackingCode,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerEmail: cleanEmail,
        serviceId: safeServiceId,
        serviceName: currentProduct.name.slice(0, BLUEPRINT_LIMITS.PRODUCT_NAME_MAX),
        category: currentProduct.category,
        quantity: safeQty,
        specsSummary: quoteSummary.specsSummary,
        unitPriceMzn: 0,
        estimatedCostMzn: 0,
        totalMzn: 0,
        paymentMethod,
        status: 'received',
        notes: cleanNotes,
        source: 'web_quote',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(trackingRef, {
        trackingCode,
        orderId,
        serviceName: currentProduct.name.slice(0, BLUEPRINT_LIMITS.PRODUCT_NAME_MAX),
        specsSummary: quoteSummary.specsSummary,
        quantity: safeQty,
        totalMzn: 0,
        status: 'received',
        estimatedReady: quoteSummary.estimatedReady.slice(0, 80),
        statusNote: 'Pedido registado via Orçamento Rápido. Aguarda confirmação da gráfica.',
        statusLog: [`${nowLabel} · Pedido recebido (${trackingCode})`],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      try {
        localStorage.setItem('mugas_last_tracking', trackingCode);
      } catch {
        // Ignore storage error in restricted mode
      }

      const waMessage = [
        `Olá Gráfica Muga’s Print! Acabei de enviar o pedido de orçamento *${trackingCode}*.`,
        `• Cliente: ${cleanName} (${cleanPhone})`,
        `• Serviço: ${currentProduct.name}`,
        `• Especificações: ${quoteSummary.specsSummary}`,
        `• Pagamento preferido: ${paymentMethod}`,
        cleanNotes ? `• Notas: ${cleanNotes}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      setCreatedOrder({
        trackingCode,
        serviceName: currentProduct.name,
        specsSummary: quoteSummary.specsSummary,
        estimatedReady: quoteSummary.estimatedReady,
        whatsappUrl: buildWhatsappUrl(waMessage),
      });

      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setNotes('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback silent
    }
  };

  return (
    <section id="orcamento" className="py-16 sm:py-20 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-mono uppercase tracking-widest text-[#E11D2E] font-semibold mb-2">
            02 · Orçamento Rápido
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14134A] tracking-tight">
            Calcule a quantidade de cópias e encadernações em segundos
          </h2>
          <p className="mt-2.5 text-slate-600 text-sm sm:text-base">
            Use a calculadora interativa para estimar folhas, tipo de espiral e tempo de produção,
            ou escolha outro serviço da gráfica para gerar o seu pedido.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* INTERACTIVE COPIES & BINDING CALCULATOR */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#14134A]/5 text-[#14134A] flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#14134A]">
                      Calculadora de Cópias & Encadernações
                    </h3>
                    <p className="text-xs text-slate-500">
                      Estime folhas, volume total de páginas e espessura da espiral
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14134A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useBatchCalc}
                    onChange={(e) => setUseBatchCalc(e.target.checked)}
                    className="rounded border-slate-300 text-[#14134A]"
                  />
                  Sincronizar com o pedido
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {/* Pages per document */}
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="calc-pages"
                      className="text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold"
                    >
                      Páginas por trabalho
                    </label>
                    <span className="font-mono text-sm font-bold text-[#14134A] tabular-nums">
                      {calcResult.safePages} pág.
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPagesPerDoc((p) => Math.max(1, p - 5))}
                      aria-label="Diminuir páginas por trabalho"
                      className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#14134A] hover:border-[#14134A] cursor-pointer shrink-0"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      id="calc-pages"
                      type="number"
                      min={1}
                      max={2000}
                      value={pagesPerDoc}
                      onChange={(e) => setPagesPerDoc(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-center font-mono text-sm font-bold text-[#14134A] tabular-nums focus:outline-none focus:border-[#2F8FD6]"
                    />
                    <button
                      type="button"
                      onClick={() => setPagesPerDoc((p) => Math.min(2000, p + 5))}
                      aria-label="Aumentar páginas por trabalho"
                      className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#14134A] hover:border-[#14134A] cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <input
                    type="range"
                    min={1}
                    max={250}
                    value={Math.min(250, pagesPerDoc)}
                    onChange={(e) => setPagesPerDoc(Number(e.target.value))}
                    aria-label="Deslizador de páginas por trabalho"
                    className="w-full accent-[#14134A] cursor-pointer"
                  />
                </div>

                {/* Copies / Exemplars */}
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="calc-copies"
                      className="text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold"
                    >
                      N.º de exemplares (cópias)
                    </label>
                    <span className="font-mono text-sm font-bold text-[#14134A] tabular-nums">
                      {calcResult.safeCopies} ex.
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.max(1, copiesCount - 1);
                        setCopiesCount(next);
                        setBindingsCount(next);
                      }}
                      aria-label="Diminuir exemplares"
                      className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#14134A] hover:border-[#14134A] cursor-pointer shrink-0"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      id="calc-copies"
                      type="number"
                      min={1}
                      max={5000}
                      value={copiesCount}
                      onChange={(e) => {
                        const next = Math.max(1, Number(e.target.value) || 1);
                        setCopiesCount(next);
                        setBindingsCount(next);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-center font-mono text-sm font-bold text-[#14134A] tabular-nums focus:outline-none focus:border-[#2F8FD6]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.min(5000, copiesCount + 1);
                        setCopiesCount(next);
                        setBindingsCount(next);
                      }}
                      aria-label="Aumentar exemplares"
                      className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#14134A] hover:border-[#14134A] cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <input
                    type="range"
                    min={1}
                    max={100}
                    value={Math.min(100, copiesCount)}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setCopiesCount(next);
                      setBindingsCount(next);
                    }}
                    aria-label="Deslizador de exemplares"
                    className="w-full accent-[#E11D2E] cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setDoubleSided(false)}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    !doubleSided
                      ? 'bg-[#14134A] text-white border-[#14134A]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  Só Frente (1 lado)
                </button>
                <button
                  type="button"
                  onClick={() => setDoubleSided(true)}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    doubleSided
                      ? 'bg-[#14134A] text-white border-[#14134A]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  Frente e Verso (poupa papel)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIncludeBinding((prev) => !prev);
                    if (!includeBinding) {
                      setBindingsCount(copiesCount);
                    }
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    includeBinding
                      ? 'bg-[#2F8FD6] text-white border-[#2F8FD6]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {includeBinding ? 'Com Encadernação' : 'Sem Encadernação'}
                </button>
              </div>

              {includeBinding && (
                <div className="grid sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 items-center">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="calc-bindings"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Qtd. de encadernações:
                    </label>
                    <input
                      id="calc-bindings"
                      type="number"
                      min={1}
                      max={calcResult.safeCopies}
                      value={bindingsCount}
                      onChange={(e) =>
                        setBindingsCount(
                          Math.max(1, Math.min(calcResult.safeCopies, Number(e.target.value) || 1)),
                        )
                      }
                      className="w-24 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-center font-mono text-xs font-bold text-[#14134A] tabular-nums"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={laminateCovers}
                      onChange={(e) => setLaminateCovers(e.target.checked)}
                      className="rounded border-slate-300 text-[#14134A]"
                    />
                    Plastificar capas frontais (maior durabilidade)
                  </label>
                </div>
              )}

              {/* Live Output Breakdown Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Total Impressões
                  </p>
                  <p className="mt-1 font-mono text-lg font-extrabold text-[#14134A] tabular-nums">
                    {calcResult.totalPrintedPages} pág.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Folhas de Papel
                  </p>
                  <p className="mt-1 font-mono text-lg font-extrabold text-[#14134A] tabular-nums">
                    {calcResult.totalSheets} fls.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Encadernações
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#E11D2E] tabular-nums">
                    {calcResult.safeBindings > 0
                      ? `${calcResult.safeBindings}× ${calcResult.spiralSpec.split(' ')[1] || 'Espiral'}`
                      : '0×'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Prazo Estimado
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-[#16A34A] tabular-nums">
                    {calcResult.estimatedDuration}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#2F8FD6] shrink-0" />
                  Recomendação por exemplar: <strong className="text-[#14134A]">{calcResult.spiralSpec}</strong>
                </p>

                <button
                  type="button"
                  onClick={handleApplyCalculator}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14134A] hover:bg-[#1e1c6b] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {calcAppliedFlash ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#7CC4FA]" />
                      Aplicado ao Pedido
                    </>
                  ) : (
                    <>Aplicar ao Pedido</>
                  )}
                </button>
              </div>
            </div>

            {/* DETAILED OPTIONS & SUMMARY */}
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <label
                  htmlFor="quote-service"
                  className="block text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold mb-2"
                >
                  1. Serviço ou Produto Principal
                </label>
                <select
                  id="quote-service"
                  value={currentProduct?.id || ''}
                  onChange={(e) => {
                    onSelectProductId(e.target.value);
                    setCreatedOrder(null);
                    if (e.target.value !== 'prod-copias' && e.target.value !== 'prod-encadernacao') {
                      setUseBatchCalc(false);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm font-medium text-[#14134A] focus:outline-none focus:border-[#2F8FD6]"
                >
                  {activeProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.categoryLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="quote-qty"
                    className="block text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold mb-2"
                  >
                    2. Quantidade total ({currentProduct?.unitLabel || 'unid.'})
                  </label>
                  <input
                    id="quote-qty"
                    type="number"
                    min={currentProduct?.minQty || 1}
                    max={100000}
                    value={useBatchCalc ? calcResult.totalPrintedPages : quantity}
                    onChange={(e) => {
                      setUseBatchCalc(false);
                      setQuantity(Math.max(1, Number(e.target.value) || 1));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm font-mono font-semibold text-[#14134A] tabular-nums focus:outline-none focus:border-[#2F8FD6]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[10, 50, 100, 250].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setUseBatchCalc(false);
                          setQuantity(Math.max(currentProduct?.minQty || 1, preset));
                        }}
                        className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-mono text-slate-600 hover:border-[#14134A] hover:text-[#14134A] cursor-pointer tabular-nums"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold mb-2">
                    3. Formato / Papel
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['A4', 'A3', 'Especial'] as FormatOption[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormatOption(fmt)}
                        className={`py-2.5 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          formatOption === fmt
                            ? 'bg-[#14134A] text-white border-[#14134A]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <span className="block text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold mb-2">
                    4. Impressão
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPrintMode('bw')}
                      className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        printMode === 'bw'
                          ? 'bg-[#14134A] text-white border-[#14134A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      Preto & Branco
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintMode('color')}
                      className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        printMode === 'color'
                          ? 'bg-[#14134A] text-white border-[#14134A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      A Cores
                    </button>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold mb-2">
                    5. Prazo de Entrega
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setUrgency('normal')}
                      className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        urgency === 'normal'
                          ? 'bg-[#14134A] text-white border-[#14134A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      Normal
                    </button>
                    <button
                      type="button"
                      onClick={() => setUrgency('express')}
                      className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        urgency === 'express'
                          ? 'bg-[#E11D2E] text-white border-[#E11D2E]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      Expresso (Prioritário)
                    </button>
                  </div>
                </div>
              </div>

              {!useBatchCalc && (
                <label className="flex items-start gap-3 p-3.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={withFinishing}
                    onChange={(e) => setWithFinishing(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#14134A]"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-[#14134A]">
                      Incluir acabamento extra (espiral, plastificação ou corte especial)
                    </span>
                    <span className="block text-xs text-slate-500">
                      Ideal para relatórios, convites ou documentos de longa duração.
                    </span>
                  </div>
                </label>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Serviço selecionado</span>
                  <span className="font-semibold text-[#14134A]">{currentProduct?.name || '—'}</span>
                </div>

                <div className="flex items-start justify-between gap-4 text-sm text-slate-600">
                  <span className="shrink-0">Especificações</span>
                  <span className="font-mono text-xs text-slate-700 text-right">
                    {quoteSummary.specsSummary}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Previsão de levantamento</span>
                  <span className="font-medium text-[#14134A]">{quoteSummary.estimatedReady}</span>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#14134A]">Cotação</span>
                  <span className="text-xs font-mono uppercase tracking-wider font-semibold text-[#2F8FD6]">
                    Sob consulta direta
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:sticky lg:top-24">
            {createdOrder ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-[#16A34A] font-semibold">
                      Solicitação Registada
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#14134A]">
                      Guarde o seu código de rastreamento
                    </h3>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Código do pedido</p>
                    <p className="font-mono text-xl font-extrabold text-[#14134A] tracking-wider tabular-nums">
                      {createdOrder.trackingCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(createdOrder.trackingCode)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:text-[#14134A] cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>

                <div className="text-sm text-slate-600 space-y-1.5 border-t border-slate-100 pt-4">
                  <p>
                    <strong className="text-[#14134A]">Serviço:</strong> {createdOrder.serviceName}
                  </p>
                  <p>
                    <strong className="text-[#14134A]">Detalhes:</strong> {createdOrder.specsSummary}
                  </p>
                  <p>
                    <strong className="text-[#14134A]">Previsão:</strong>{' '}
                    {createdOrder.estimatedReady}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  <a
                    href={createdOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold transition-colors"
                  >
                    Enviar Ficheiros / Receber Cotação no WhatsApp
                    <ArrowRight className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onOrderCreated(createdOrder.trackingCode)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#14134A] hover:bg-[#1e1c6b] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <PackageSearch className="w-4 h-4" />
                    Acompanhar Pedido Agora
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreatedOrder(null)}
                    className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-[#14134A] cursor-pointer"
                  >
                    Fazer outro orçamento
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <Calculator className="w-5 h-5 text-[#E11D2E]" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#14134A]">
                      Pedir Orçamento Online
                    </h3>
                    <p className="text-xs text-slate-500">
                      Receba um código para acompanhar a produção em tempo real.
                    </p>
                  </div>
                </div>

                {formError && (
                  <div className="p-3 rounded-lg bg-[#E11D2E]/10 border border-[#E11D2E]/25 text-xs font-medium text-[#E11D2E]">
                    {formError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="order-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Nome completo *
                  </label>
                  <input
                    id="order-name"
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.CUSTOMER_NAME_MAX}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex.: António Sitoe"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F8FD6]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Telemóvel / WhatsApp *
                  </label>
                  <input
                    id="order-phone"
                    type="tel"
                    required
                    maxLength={BLUEPRINT_LIMITS.CUSTOMER_PHONE_MAX}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Ex.: 84 123 4567"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-[#2F8FD6]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="order-email"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      E-mail (opcional)
                    </label>
                    <input
                      id="order-email"
                      type="email"
                      maxLength={BLUEPRINT_LIMITS.CUSTOMER_EMAIL_MAX}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="nome@exemplo.com"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F8FD6]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="order-payment"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Pagamento preferido
                    </label>
                    <select
                      id="order-payment"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#2F8FD6]"
                    >
                      <option value="M-Pesa">M-Pesa</option>
                      <option value="e-Mola">e-Mola</option>
                      <option value="Numerário">Numerário no levantamento</option>
                      <option value="Transferência">Transferência</option>
                      <option value="A Combinar">A Combinar</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="order-notes"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Notas ou detalhes do trabalho
                  </label>
                  <textarea
                    id="order-notes"
                    rows={3}
                    maxLength={BLUEPRINT_LIMITS.ORDER_NOTES_MAX}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex.: Texto do convite, frente e verso, ou hora prevista de envio do PDF..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F8FD6]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !currentProduct}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'A registar pedido...' : 'Enviar Pedido e Gerar Rastreio'}
                </button>

                <a
                  href={buildWhatsappUrl(
                    `Olá Gráfica Muga’s Print! Gostaria de pedir um orçamento:\n• Serviço: ${currentProduct?.name || ''}\n• Especificações: ${quoteSummary.specsSummary}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 hover:border-[#14134A] text-[#14134A] text-xs font-semibold transition-colors"
                >
                  Ou pedir diretamente pelo WhatsApp
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
