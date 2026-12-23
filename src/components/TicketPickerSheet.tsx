import { useState } from 'react';
import { CheckCircle2, CreditCard, Lock, Plus, Shuffle, Smartphone, Trash2, Wallet, X } from 'lucide-react';
import type { LotteryDraw, PaymentMethod, ResponsibleLimits } from '../types/lottery';
import { formatEtb, formatPaymentMethod, generateQuickPick } from '../lib/format';
import { hapticImpact, hapticNotification, hapticSelection } from '../lib/telegram';

export interface TicketLine {
  id: string;
  numbers: number[];
  bonus?: number;
}

interface TicketPickerSheetProps {
  draw: LotteryDraw;
  walletBalanceEtb: number;
  limits: ResponsibleLimits;
  onClose: () => void;
  onCompletePurchase: (payload: {
    draw: LotteryDraw;
    lines: TicketLine[];
    paymentMethod: PaymentMethod;
    totalEtb: number;
  }) => { ok: boolean; error?: string; paymentRef?: string };
}

export function TicketPickerSheet({
  draw,
  walletBalanceEtb,
  limits,
  onClose,
  onCompletePurchase,
}: TicketPickerSheetProps) {
  const [step, setStep] = useState<'pick' | 'checkout' | 'verify' | 'receipt'>('pick');
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>(() =>
    generateQuickPick(draw.pickCount, draw.maxNumber, draw.bonusMax).numbers
  );
  const [selectedBonus, setSelectedBonus] = useState<number | undefined>(() =>
    draw.bonusMax ? generateQuickPick(draw.pickCount, draw.maxNumber, draw.bonusMax).bonus : undefined
  );
  const [lines, setLines] = useState<TicketLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [phoneInput, setPhoneInput] = useState('+251 9');
  const [pinCode, setPinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [receiptRef, setReceiptRef] = useState('');

  const selfExcluded =
    limits.selfExcludedUntil && new Date(limits.selfExcludedUntil).getTime() > Date.now();

  const toggleNumber = (n: number) => {
    setErrorMsg('');
    hapticSelection();
    setSelectedNumbers((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= draw.pickCount) return prev;
      return [...prev, n].sort((a, b) => a - b);
    });
  };

  const handleQuickPick = () => {
    hapticImpact('light');
    const qp = generateQuickPick(draw.pickCount, draw.maxNumber, draw.bonusMax);
    setSelectedNumbers(qp.numbers);
    setSelectedBonus(qp.bonus);
    setErrorMsg('');
  };

  const isCurrentLineValid =
    selectedNumbers.length === draw.pickCount &&
    (!draw.bonusMax || selectedBonus !== undefined);

  const handleAddLine = () => {
    if (!isCurrentLineValid) return;
    hapticImpact('light');
    const newLine: TicketLine = {
      id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      numbers: [...selectedNumbers],
      bonus: selectedBonus,
    };
    setLines((prev) => [...prev, newLine]);
    const qp = generateQuickPick(draw.pickCount, draw.maxNumber, draw.bonusMax);
    setSelectedNumbers(qp.numbers);
    setSelectedBonus(qp.bonus);
    setErrorMsg('');
  };

  const removeLine = (id: string) => {
    hapticSelection();
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const activeLines: TicketLine[] =
    lines.length > 0
      ? lines
      : isCurrentLineValid
        ? [{ id: 'single', numbers: selectedNumbers, bonus: selectedBonus }]
        : [];

  const totalEtb = activeLines.length * draw.ticketPriceEtb;

  const proceedToCheckout = () => {
    if (selfExcluded) {
      setErrorMsg('Your account is currently in a responsible gaming pause.');
      return;
    }
    if (activeLines.length === 0) {
      setErrorMsg(`Please pick ${draw.pickCount} numbers${draw.bonusMax ? ' and a bonus ball' : ''}.`);
      return;
    }
    if (totalEtb > limits.maxSingleTicketOrderEtb) {
      setErrorMsg(
        `Order exceeds your single ticket limit of ${formatEtb(limits.maxSingleTicketOrderEtb)}.`
      );
      return;
    }
    setErrorMsg('');
    setStep('checkout');
  };

  const handleInitiatePayment = () => {
    setErrorMsg('');
    if (paymentMethod === 'wallet' && walletBalanceEtb < totalEtb) {
      setErrorMsg('Insufficient wallet balance. Choose Telebirr, CBE Birr, or top up your wallet.');
      return;
    }
    if ((paymentMethod === 'telebirr' || paymentMethod === 'cbe_birr') && phoneInput.trim().length < 10) {
      setErrorMsg('Enter a valid Ethiopian phone number for payment confirmation.');
      return;
    }
    setStep('verify');
  };

  const handleConfirmPurchase = () => {
    if (paymentMethod !== 'wallet' && pinCode.trim().length < 4) {
      setErrorMsg('Enter the 4-digit verification code to confirm.');
      return;
    }
    const result = onCompletePurchase({
      draw,
      lines: activeLines,
      paymentMethod,
      totalEtb,
    });
    if (!result.ok) {
      setErrorMsg(result.error || 'Could not complete purchase.');
      hapticNotification('error');
      return;
    }
    setReceiptRef(result.paymentRef || '');
    setStep('receipt');
    hapticNotification('success');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs">
      <div className="w-full max-w-[430px] max-h-[92dvh] bg-white rounded-t-3xl flex flex-col overflow-hidden animate-sheet shadow-2xl">
        {/* Mobile grab handle */}
        <div className="w-10 h-1.5 rounded-full bg-[#CBD5D0] mx-auto mt-3 shrink-0" />

        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[#EDF1EF] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] text-[#4B5D56] font-mono">
              {draw.code} · {formatEtb(draw.ticketPriceEtb)} per ticket
            </p>
            <h2 className="text-base font-bold text-[#0C1814] truncate">
              {step === 'pick'
                ? draw.title
                : step === 'checkout'
                  ? 'Secure Checkout'
                  : step === 'verify'
                    ? 'Confirm Payment'
                    : 'Tickets Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-[#4B5D56] hover:bg-[#F4F6F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {step === 'pick' && (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[#4B5D56]">
                  Selected{' '}
                  <span className="font-mono font-semibold text-[#0C1814]">
                    {selectedNumbers.length}/{draw.pickCount}
                  </span>{' '}
                  numbers{draw.bonusMax ? ' + Bonus' : ''}
                </p>
                <button
                  type="button"
                  onClick={handleQuickPick}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#EDF1EF] active:bg-[#DFE6E2] text-xs font-semibold text-[#0C1814] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Quick Pick</span>
                </button>
              </div>

              {/* 6-column tactile number grid for generous phone tap targets */}
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: draw.maxNumber }).map((_, idx) => {
                  const num = idx + 1;
                  const active = selectedNumbers.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => toggleNumber(num)}
                      className={`h-11 rounded-full font-mono text-sm font-semibold tabular-nums transition-all cursor-pointer ${
                        active
                          ? 'bg-[#047857] text-white scale-[1.03]'
                          : 'bg-[#F4F6F5] text-[#0C1814] hover:bg-[#E4EAE7]'
                      }`}
                    >
                      {String(num).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>

              {/* Bonus Ball Selector */}
              {draw.bonusMax && (
                <div className="space-y-2.5 pt-2 border-t border-[#EDF1EF]">
                  <p className="text-xs font-semibold text-[#4B5D56]">
                    Bonus Ball (Pick 1 from 1–{draw.bonusMax})
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: draw.bonusMax }).map((_, idx) => {
                      const num = idx + 1;
                      const active = selectedBonus === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            hapticSelection();
                            setSelectedBonus(num);
                          }}
                          className={`h-10 rounded-full font-mono text-sm font-semibold tabular-nums transition-all cursor-pointer ${
                            active
                              ? 'bg-[#B45309] text-white'
                              : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          {String(num).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add another line */}
              <div className="flex items-center justify-between pt-2 border-t border-[#EDF1EF]">
                <span className="text-xs text-[#4B5D56]">Want more chances?</span>
                <button
                  type="button"
                  disabled={!isCurrentLineValid}
                  onClick={handleAddLine}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[#DDE4E0] text-xs font-semibold text-[#0C1814] hover:border-emerald-700/40 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Ticket Line</span>
                </button>
              </div>

              {lines.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#4B5D56]">
                    Added Lines ({lines.length})
                  </p>
                  <div className="divide-y divide-[#EDF1EF] border border-[#DDE4E0] rounded-xl overflow-hidden">
                    {lines.map((line) => (
                      <div
                        key={line.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#F9FBFA]"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          {line.numbers.map((n) => (
                            <span
                              key={n}
                              className="w-7 h-7 rounded-full bg-[#064E3B] text-white font-mono text-xs flex items-center justify-center tabular-nums"
                            >
                              {String(n).padStart(2, '0')}
                            </span>
                          ))}
                          {line.bonus !== undefined && (
                            <span className="w-7 h-7 rounded-full bg-[#B45309] text-white font-mono text-xs flex items-center justify-center tabular-nums">
                              {String(line.bonus).padStart(2, '0')}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          aria-label="Remove line"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#4B5D56] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#F4F6F5] p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#4B5D56]">Tickets ({activeLines.length})</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0C1814]">
                    {formatEtb(totalEtb)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#4B5D56]">
                  <span>Draw</span>
                  <span>{draw.title} ({draw.code})</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#4B5D56]">Select Payment Method</p>
                {[
                  {
                    id: 'wallet' as const,
                    title: 'Tewedaj Wallet',
                    sub: `Balance: ${formatEtb(walletBalanceEtb)}`,
                    icon: Wallet,
                  },
                  {
                    id: 'telebirr' as const,
                    title: 'Telebirr',
                    sub: 'Instant mobile money checkout',
                    icon: Smartphone,
                  },
                  {
                    id: 'cbe_birr' as const,
                    title: 'CBE Birr',
                    sub: 'Commercial Bank mobile wallet',
                    icon: Smartphone,
                  },
                  {
                    id: 'bank_card' as const,
                    title: 'Bank Card',
                    sub: 'Visa / Mastercard encrypted pay',
                    icon: CreditCard,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        hapticSelection();
                        setPaymentMethod(opt.id);
                        setErrorMsg('');
                      }}
                      className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#047857] bg-emerald-50/50'
                          : 'border-[#DDE4E0] bg-white hover:border-[#B6C4BC]'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#EDF1EF] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#047857]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#0C1814]">{opt.title}</p>
                        <p className="text-xs text-[#4B5D56] tabular-nums">{opt.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {(paymentMethod === 'telebirr' || paymentMethod === 'cbe_birr') && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#4B5D56]">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+251 911 234 567"
                    className="w-full min-h-[46px] px-4 rounded-xl border border-[#DDE4E0] text-sm font-mono focus:outline-none focus:border-[#047857]"
                  />
                </div>
              )}
            </div>
          )}

          {step === 'verify' && (
            <div className="space-y-5 py-2">
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#F4F6F5]">
                <Lock className="w-5 h-5 text-[#047857] shrink-0" />
                <div className="text-sm text-[#31413B]">
                  Paying <strong className="tabular-nums">{formatEtb(totalEtb)}</strong> via{' '}
                  <strong>{formatPaymentMethod(paymentMethod)}</strong>.
                </div>
              </div>

              {paymentMethod !== 'wallet' ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#4B5D56]">
                    Enter 4-digit Verification Code (demo accepts any 4 digits)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="••••"
                    className="w-full min-h-[52px] px-4 rounded-xl border border-[#DDE4E0] text-center text-xl font-mono tracking-[0.4em] focus:outline-none focus:border-[#047857]"
                  />
                </div>
              ) : (
                <p className="text-sm text-[#4B5D56] leading-relaxed">
                  {formatEtb(totalEtb)} will be deducted from your Tewedaj Wallet. Remaining balance after purchase:{' '}
                  <strong className="text-[#0C1814] tabular-nums">
                    {formatEtb(walletBalanceEtb - totalEtb)}
                  </strong>
                  .
                </p>
              )}
            </div>
          )}

          {step === 'receipt' && (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-[#047857] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-[#0C1814]">
                  {activeLines.length} {activeLines.length === 1 ? 'Ticket' : 'Tickets'} Purchased
                </h3>
                <p className="text-sm text-[#4B5D56]">
                  Good luck in {draw.title}. We will alert you immediately when draw results go live.
                </p>
              </div>
              <div className="rounded-2xl bg-[#F4F6F5] p-4 text-left space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#4B5D56]">Reference</span>
                  <span className="font-mono font-semibold text-[#0C1814]">{receiptRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5D56]">Method</span>
                  <span className="text-[#0C1814]">{formatPaymentMethod(paymentMethod)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5D56]">Total Paid</span>
                  <span className="font-mono font-semibold tabular-nums text-[#047857]">
                    {formatEtb(totalEtb)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-[#EDF1EF] bg-white pb-safe shrink-0">
          {step === 'pick' && (
            <button
              type="button"
              onClick={proceedToCheckout}
              className="w-full min-h-[48px] rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-sm font-bold transition-colors active:scale-[0.98] tabular-nums cursor-pointer"
            >
              Continue to Checkout · {formatEtb(totalEtb)}
            </button>
          )}
          {step === 'checkout' && (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('pick')}
                className="min-h-[48px] px-4 rounded-xl border border-[#DDE4E0] text-sm font-semibold text-[#0C1814] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleInitiatePayment}
                className="flex-1 min-h-[48px] rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-sm font-bold transition-colors tabular-nums cursor-pointer"
              >
                Pay {formatEtb(totalEtb)}
              </button>
            </div>
          )}
          {step === 'verify' && (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="min-h-[48px] px-4 rounded-xl border border-[#DDE4E0] text-sm font-semibold text-[#0C1814] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="flex-1 min-h-[48px] rounded-xl bg-[#0C1814] hover:bg-[#064E3B] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Confirm & Issue Tickets
              </button>
            </div>
          )}
          {step === 'receipt' && (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
