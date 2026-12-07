import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatPaiseToRupees } from '@splitbite/shared';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';

export function BillBreakdownPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const { data: roomData } = useQuery({
    queryKey: ['room', code],
    queryFn: () => api.rooms.get(code!),
    enabled: !!code,
  });

  const { data: billData, isLoading } = useQuery({
    queryKey: ['bill-preview', code],
    queryFn: () => api.rooms.previewBill(code!),
    enabled: !!code,
  });

  if (isLoading || !billData) {
    return <div className="h-64 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />;
  }

  const room = roomData?.room;
  const breakdown = billData.breakdown;
  const isHost = room?.hostId === user?.id;
  const reconciledSum = breakdown.participants.reduce((s, p) => s + p.totalPaise, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/rooms/${code}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Room {code}
        </Link>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Reconciled: {formatPaiseToRupees(reconciledSum)} ==={' '}
          {formatPaiseToRupees(breakdown.grandTotalPaise)}
        </span>
      </div>

      {/* Overall Summary */}
      <section className="bg-white rounded-2xl border border-[#EFECE6] p-6">
        <h1 className="text-2xl font-extrabold">Transparent Bill Breakdown</h1>
        <p className="text-sm text-stone-500 mt-1">
          GST & discounts are split proportionally by food subtotal. Delivery, packaging & platform fees are split{' '}
          <strong>{breakdown.feeSplitMode === 'EQUAL' ? 'equally' : 'proportionally'}</strong>{' '}
          using Hamilton Largest Remainder rounding.
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="p-3 rounded-xl bg-[#FAF8F5]">
            <p className="text-xs text-stone-500">Food Subtotal</p>
            <p className="font-bold tabular-nums mt-0.5">
              {formatPaiseToRupees(breakdown.subtotalPaise)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF8F5]">
            <p className="text-xs text-stone-500">GST + Fees</p>
            <p className="font-bold tabular-nums mt-0.5">
              {formatPaiseToRupees(
                breakdown.taxTotalPaise +
                  breakdown.deliveryFeePaise +
                  breakdown.packagingFeePaise +
                  breakdown.platformFeePaise,
              )}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50">
            <p className="text-xs text-emerald-700">Discounts</p>
            <p className="font-bold tabular-nums text-emerald-700 mt-0.5">
              -{formatPaiseToRupees(breakdown.discountTotalPaise)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-brand-50">
            <p className="text-xs text-brand-700">Grand Total</p>
            <p className="font-extrabold tabular-nums text-brand-700 mt-0.5">
              {formatPaiseToRupees(breakdown.grandTotalPaise)}
            </p>
          </div>
        </div>
      </section>

      {/* Individual Participant Receipts */}
      <section className="grid sm:grid-cols-2 gap-4">
        {breakdown.participants.map((p) => (
          <div
            key={p.participantId}
            className="bg-white rounded-2xl border border-[#EFECE6] p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <h2 className="font-bold text-base">{p.name}</h2>
                <span className="text-lg font-extrabold tabular-nums text-brand-700">
                  {formatPaiseToRupees(p.totalPaise)}
                </span>
              </div>

              <div className="mt-3 space-y-1.5">
                {p.itemAllocations.length === 0 ? (
                  <p className="text-xs text-stone-400">No items ordered</p>
                ) : (
                  p.itemAllocations.map((a, idx) => (
                    <div key={`${a.itemId}-${idx}`} className="flex justify-between text-xs">
                      <span className="text-stone-700">
                        {a.itemName}{' '}
                        {a.isShared && (
                          <span className="text-brand-600 font-semibold">
                            ({a.shareFractionLabel})
                          </span>
                        )}
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatPaiseToRupees(a.sharePaise)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-100 space-y-1 text-xs text-stone-500">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="tabular-nums">{formatPaiseToRupees(p.itemsSubtotalPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (GST)</span>
                <span className="tabular-nums">+{formatPaiseToRupees(p.taxPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery + Packaging + Platform</span>
                <span className="tabular-nums">
                  +{formatPaiseToRupees(p.deliveryFeePaise + p.packagingFeePaise + p.platformFeePaise)}
                </span>
              </div>
              {p.discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount Share</span>
                  <span className="tabular-nums">-{formatPaiseToRupees(p.discountPaise)}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Checkout CTA */}
      <div className="flex justify-end gap-3">
        {room?.status === 'ORDERED' || room?.status === 'SETTLED' ? (
          <Link
            to={`/rooms/${code}/settlements`}
            className="px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            Go to Settlements
          </Link>
        ) : isHost ? (
          <button
            onClick={() => navigate(`/rooms/${code}/checkout`)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
          >
            <Lock className="w-4 h-4" />
            Proceed to Checkout Preview
          </button>
        ) : (
          <p className="text-xs text-stone-500">
            Waiting for host ({room?.hostName}) to lock & finalize the order.
          </p>
        )}
      </div>
    </div>
  );
}
