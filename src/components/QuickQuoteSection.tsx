import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  PackageSearch,
  Send,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  type PaymentMethod,
  type Product,
} from '../types.ts';
import {
  buildWhatsappUrl,
  formatMzn,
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

  const [quantity, setQuantity] = useState<number>(25);
  const [printMode, setPrintMode] = useState<PrintMode>('bw');
  const [formatOption, setFormatOption] = useState<FormatOption>('A4');
  const [withFinishing, setWithFinishing] = useState<boolean>(false);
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
    totalMzn: number;
    specsSummary: string;
    whatsappUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (currentProduct && quantity < currentProduct.minQty) {
      setQuantity(currentProduct.minQty);
    }
  }, [currentProduct, quantity]);

  const pricing = useMemo(() => {
    if (!currentProduct) {
      return {
        effectiveUnitPrice: 0,
        subtotal: 0,
        discountRate: 0,
        discountAmount: 0,
        totalMzn: 0,
        estimatedCostMzn: 0,
        estimatedReady: 'No mesmo dia',
        specsSummary: '',
      };
    }

    const safeQty = Math.max(currentProduct.minQty, Math.min(100000, Math.round(quantity || 1)));
    let unit = currentProduct.unitPriceMzn;
    let unitCost = currentProduct.unitCostMzn;

    if (currentProduct.category === 'rep') {
      if (printMode === 'color') {
        unit *= 2.4;
        unitCost *= 2.1;
      }
      if (formatOption === 'A3') {
        unit *= 1.8;
        unitCost *= 1.7;
      }
    } else if (formatOption === 'Especial') {
      unit *= 1.2;
      unitCost *= 1.15;
    }

    const finishingPerUnit = withFinishing ? (currentProduct.category === 'rep' ? 35 : 15) : 0;
    const finishingCostPerUnit = withFinishing ? (currentProduct.category === 'rep' ? 14 : 6) : 0;

    const unitWithFinish = unit + finishingPerUnit;
    const costWithFinish = unitCost + finishingCostPerUnit;

    const urgencyMultiplier = urgency === 'express' ? 1.15 : 1;
    const adjustedUnit = unitWithFinish * urgencyMultiplier;

    const subtotal = adjustedUnit * safeQty;
    const discountRate = safeQty >= 200 ? 0.15 : safeQty >= 50 ? 0.08 : 0;
    const discountAmount = subtotal * discountRate;
    const totalMzn = Math.round(subtotal - discountAmount);
    const estimatedCostMzn = Math.round(costWithFinish * safeQty);

    const modeLabel =
      currentProduct.category === 'rep'
        ? printMode === 'color'
          ? 'Cores'
          : 'Preto & Branco'
        : 'Padrão';
    const finishLabel = withFinishing ? ' + Acabamento reforçado' : '';
    const urgencyLabel = urgency === 'express' ? ' · Expresso' : '';
    const specsSummary = `${safeQty}× (${formatOption}, ${modeLabel}${finishLabel}${urgencyLabel})`.slice(
      0,
      BLUEPRINT_LIMITS.SPECS_SUMMARY_MAX,
    );

    const estimatedReady =
      urgency === 'express'
        ? 'Hoje (atendimento prioritário)'
        : currentProduct.turnaroundLabel;

    return {
      effectiveUnitPrice: Math.round(adjustedUnit * 100) / 100,
      subtotal: Math.round(subtotal),
      discountRate,
      discountAmount: Math.round(discountAmount),
      totalMzn,
      estimatedCostMzn,
      estimatedReady,
      specsSummary,
    };
  }, [currentProduct, quantity, printMode, formatOption, withFinishing, urgency]);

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

    const safeQty = Math.max(currentProduct.minQty, Math.min(100000, Math.round(quantity || 1)));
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
        specsSummary: pricing.specsSummary,
        unitPriceMzn: pricing.effectiveUnitPrice,
        estimatedCostMzn: pricing.estimatedCostMzn,
        totalMzn: pricing.totalMzn,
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
        specsSummary: pricing.specsSummary,
        quantity: safeQty,
        totalMzn: pricing.totalMzn,
        status: 'received',
        estimatedReady: pricing.estimatedReady.slice(0, 80),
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
        `Olá Gráfica Muga’s Print! Acabei de registar o pedido *${trackingCode}*.`,
        `• Cliente: ${cleanName} (${cleanPhone})`,
        `• Serviço: ${currentProduct.name}`,
        `• Especificações: ${pricing.specsSummary}`,
        `• Total estimado: ${formatMzn(pricing.totalMzn)} (${paymentMethod})`,
        cleanNotes ? `• Notas: ${cleanNotes}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      setCreatedOrder({
        trackingCode,
        serviceName: currentProduct.name,
        totalMzn: pricing.totalMzn,
        specsSummary: pricing.specsSummary,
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
            Calcule o preço na hora e reserve o seu pedido
          </h2>
          <p className="mt-2.5 text-slate-600 text-sm sm:text-base">
            Sem esperar por resposta para saber quanto vai pagar. Configure as quantidades, veja o
            desconto de volume automaticamente e gere o seu código de rastreamento.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <label
                htmlFor="quote-service"
                className="block text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold mb-2"
              >
                1. Serviço ou Produto
              </label>
              <select
                id="quote-service"
                value={currentProduct?.id || ''}
                onChange={(e) => {
                  onSelectProductId(e.target.value);
                  setCreatedOrder(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm font-medium text-[#14134A] focus:outline-none focus:border-[#2F8FD6]"
              >
                {activeProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {formatMzn(product.unitPriceMzn)} / {product.unitLabel}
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
                  2. Quantidade ({currentProduct?.unitLabel || 'unid.'})
                </label>
                <input
                  id="quote-qty"
                  type="number"
                  min={currentProduct?.minQty || 1}
                  max={100000}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm font-mono font-semibold text-[#14134A] tabular-nums focus:outline-none focus:border-[#2F8FD6]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[10, 50, 100, 250].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuantity(Math.max(currentProduct?.minQty || 1, preset))}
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
                    Expresso (+15%)
                  </button>
                </div>
              </div>
            </div>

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

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Subtotal ({quantity}×)</span>
                <span className="font-mono tabular-nums">{formatMzn(pricing.subtotal)}</span>
              </div>

              {pricing.discountRate > 0 && (
                <div className="flex items-center justify-between text-sm text-[#16A34A] font-medium">
                  <span>Desconto de volume ({Math.round(pricing.discountRate * 100)}%)</span>
                  <span className="font-mono tabular-nums">-{formatMzn(pricing.discountAmount)}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Previsão de levantamento</span>
                <span className="font-medium text-[#14134A]">{pricing.estimatedReady}</span>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                <span className="font-display font-bold text-[#14134A]">Total Estimado</span>
                <span className="font-mono text-2xl sm:text-3xl font-extrabold text-[#E11D2E] tabular-nums">
                  {formatMzn(pricing.totalMzn)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            {createdOrder ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-[#16A34A] font-semibold">
                      Pedido Registado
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
                  <p className="tabular-nums">
                    <strong className="text-[#14134A]">Valor estimado:</strong>{' '}
                    {formatMzn(createdOrder.totalMzn)}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  <a
                    href={createdOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold transition-colors"
                  >
                    Enviar Ficheiros / Confirmar no WhatsApp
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
                      Confirmar Pedido Online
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
                  {submitting ? 'A registar pedido...' : 'Gerar Pedido e Código de Rastreio'}
                </button>

                <a
                  href={buildWhatsappUrl(
                    `Olá Gráfica Muga’s Print! Gostaria de um orçamento rápido:\n• Serviço: ${currentProduct?.name || ''}\n• Especificações: ${pricing.specsSummary}\n• Valor estimado no site: ${formatMzn(pricing.totalMzn)}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 hover:border-[#14134A] text-[#14134A] text-xs font-semibold transition-colors"
                >
                  Ou enviar apenas pelo WhatsApp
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
