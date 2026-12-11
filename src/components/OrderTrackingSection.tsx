import { useEffect, useState, type FormEvent } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Clock,
  Layers,
  PackageCheck,
  PackageSearch,
  Printer,
  Search,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  ORDER_STATUS_META,
  type PublicTrackingRecord,
} from '../types.ts';
import { buildWhatsappUrl, formatMzn } from '../data/defaults.ts';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';

interface OrderTrackingSectionProps {
  externalTrackingCode: string;
}

const TIMELINE_STEPS = [
  { key: 'received', label: 'Recebido', icon: Clock },
  { key: 'in_production', label: 'Em Produção', icon: Printer },
  { key: 'finishing', label: 'Acabamento', icon: Layers },
  { key: 'ready', label: 'Pronto / Entregue', icon: PackageCheck },
] as const;

export function OrderTrackingSection({ externalTrackingCode }: OrderTrackingSectionProps) {
  const [codeInput, setCodeInput] = useState(externalTrackingCode || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackingData, setTrackingData] = useState<PublicTrackingRecord | null>(null);
  const [lastSavedCode, setLastSavedCode] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mugas_last_tracking') || '';
      setLastSavedCode(saved);
    } catch {
      // Ignore storage read failure
    }
  }, [externalTrackingCode]);

  const lookupCode = async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    setErrorMsg('');
    setTrackingData(null);

    if (!BLUEPRINT_LIMITS.TRACKING_PATTERN.test(clean)) {
      setErrorMsg('Introduza um código válido no formato MP-XXXXXX (ex.: MP-SEED01).');
      return;
    }

    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'publicTracking', clean));
      if (!snap.exists()) {
        setErrorMsg(
          `Não encontrámos nenhum pedido com o código ${clean}. Verifique as letras ou confirme connosco no WhatsApp.`,
        );
      } else {
        setTrackingData(snap.data() as PublicTrackingRecord);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `publicTracking/${clean}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (externalTrackingCode) {
      setCodeInput(externalTrackingCode);
      void lookupCode(externalTrackingCode);
    }
  }, [externalTrackingCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void lookupCode(codeInput);
  };

  const currentMeta = trackingData ? ORDER_STATUS_META[trackingData.status] : null;
  const activeStepIndex = currentMeta ? currentMeta.stepIndex : 0;

  return (
    <section id="rastrear" className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-mono uppercase tracking-widest text-[#E11D2E] font-semibold">
              03 · Rastreamento em Tempo Real
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14134A] tracking-tight">
              Acompanhe o seu pedido antes de sair de casa
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Introduza o código recebido após o orçamento para saber exatamente em que etapa está o
              seu trabalho e quando passar pela Estrada Nacional N.º 1 para levantar.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <PackageSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Ex.: MP-XXXXXX"
                    aria-label="Código de rastreamento"
                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-white border border-slate-300 font-mono text-sm font-semibold text-[#14134A] uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:border-[#2F8FD6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#14134A] hover:bg-[#1e1c6b] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  {loading ? 'A procurar...' : 'Consultar'}
                </button>
              </div>

              {lastSavedCode && (
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <span>Último pedido neste dispositivo:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCodeInput(lastSavedCode);
                      void lookupCode(lastSavedCode);
                    }}
                    className="font-mono font-bold text-[#2F8FD6] hover:underline cursor-pointer"
                  >
                    {lastSavedCode}
                  </button>
                </div>
              )}
            </form>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 min-h-[260px] flex flex-col justify-center">
              {errorMsg ? (
                <div className="text-center space-y-3 py-4">
                  <p className="text-sm font-medium text-[#E11D2E]">{errorMsg}</p>
                  <a
                    href={buildWhatsappUrl(
                      `Olá! Gostaria de verificar o estado do pedido ${codeInput || ''}.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14134A] underline underline-offset-4"
                  >
                    Confirmar estado no WhatsApp 864 353 166
                  </a>
                </div>
              ) : trackingData && currentMeta ? (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                        Código {trackingData.trackingCode}
                      </p>
                      <h3 className="font-display text-xl font-bold text-[#14134A]">
                        {trackingData.serviceName}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{trackingData.specsSummary}</p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-2.5 py-1 rounded border text-xs font-semibold ${currentMeta.colorClass}`}
                      >
                        {currentMeta.label}
                      </span>
                      <p className="mt-1.5 font-mono text-sm font-bold text-[#14134A] tabular-nums">
                        {formatMzn(trackingData.totalMzn)}
                      </p>
                    </div>
                  </div>

                  {trackingData.status !== 'cancelled' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {TIMELINE_STEPS.map((step, index) => {
                        const Icon = step.icon;
                        const completed = activeStepIndex >= index;
                        const current = activeStepIndex === index;
                        return (
                          <div
                            key={step.key}
                            className={`p-3 rounded-xl border ${
                              completed
                                ? 'border-[#14134A] bg-[#14134A]/[0.03]'
                                : 'border-slate-200 bg-slate-50/60 opacity-65'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <Icon
                                className={`w-4 h-4 ${
                                  completed ? 'text-[#E11D2E]' : 'text-slate-400'
                                }`}
                              />
                              {completed && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                              )}
                            </div>
                            <p
                              className={`text-xs font-semibold ${
                                current || completed ? 'text-[#14134A]' : 'text-slate-500'
                              }`}
                            >
                              {index + 1}. {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#14134A]">
                        Estado atual: {trackingData.statusNote}
                      </span>
                      <span className="font-mono text-slate-500">
                        Previsão: {trackingData.estimatedReady}
                      </span>
                    </div>

                    {trackingData.statusLog && trackingData.statusLog.length > 0 && (
                      <ul className="pt-2 border-t border-slate-200 space-y-1 text-xs font-mono text-slate-600">
                        {trackingData.statusLog.map((entry, idx) => (
                          <li key={idx}>• {entry}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 space-y-2">
                  <PackageSearch className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-[#14134A]">
                    Consulte qualquer pedido em segundos
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Assim que submete um orçamento rápido ou realiza um pedido ao balcão, recebe um
                    código único (ex.: MP-XXXXXX) para acompanhar cada fase da impressão.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
