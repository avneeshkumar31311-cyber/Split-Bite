import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { formatPaiseToRupees, type SettlementDTO } from '@splitbite/shared';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  Receipt,
  XCircle,
} from 'lucide-react';
import { SettlementStatusBadge } from '../components/StatusBadge';
import { useRoomSocket } from '../hooks/useRoomSocket';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useRoomStore } from '../store/roomStore';

export function SettlementDashboardPage() {
  const { code } = useParams<{ code: string }>();
  const user = useAuthStore((s) => s.user);
  const { settlements, setSettlements, updateSettlement } = useRoomStore();
  useRoomSocket(code);

  const [upiRefInputs, setUpiRefInputs] = useState<Record<string, string>>({});
  const [qrSettlement, setQrSettlement] = useState<SettlementDTO | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: roomData } = useQuery({
    queryKey: ['room', code],
    queryFn: () => api.rooms.get(code!),
    enabled: !!code,
  });

  const { isLoading } = useQuery({
    queryKey: ['settlements', code],
    queryFn: async () => {
      const res = await api.rooms.getSettlements(code!);
      setSettlements(res.settlements);
      return res.settlements;
    },
    enabled: !!code,
  });

  const room = roomData?.room;

  const handleClaim = async (id: string) => {
    setError(null);
    try {
      const { settlement } = await api.settlements.claim(id, upiRefInputs[id]);
      updateSettlement(settlement);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to claim payment');
    }
  };

  const handleConfirm = async (id: string) => {
    setError(null);
    try {
      const { settlement } = await api.settlements.confirm(id);
      updateSettlement(settlement);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm payment');
    }
  };

  const handleDispute = async (id: string) => {
    setError(null);
    try {
      const { settlement } = await api.settlements.dispute(id);
      updateSettlement(settlement);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to dispute payment');
    }
  };

  const copyUpi = async (upiId: string, id: string) => {
    await navigator.clipboard.writeText(upiId);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (isLoading && settlements.length === 0) {
    return <div className="h-64 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />;
  }

  const confirmedCount = settlements.filter((s) => s.status === 'CONFIRMED').length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="bg-white rounded-2xl border border-[#EFECE6] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold text-brand-600">
            ROOM {code}
          </span>
          <h1 className="text-2xl font-extrabold mt-0.5">Settlement Tracker</h1>
          <p className="text-sm text-stone-500 mt-1">
            {confirmedCount} of {settlements.length} reimbursements confirmed
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/history/${code}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 text-stone-800 text-xs font-semibold hover:bg-stone-200"
          >
            <Receipt className="w-4 h-4" />
            Final Bill Snapshot
          </Link>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {settlements.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EFECE6] p-8 text-center text-sm text-stone-500">
          No settlements owed (only the host ordered items or amounts were ₹0.00).
        </div>
      ) : (
        <div className="space-y-4">
          {settlements.map((s) => {
            const isPayer = user?.id === s.payerId;
            const isPayee = user?.id === s.payeeId;

            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-[#EFECE6] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base">
                        {s.payerName} → {s.payeeName}
                      </span>
                      <SettlementStatusBadge status={s.status} />
                    </div>
                    {s.upiRef && (
                      <p className="text-xs text-stone-500 mt-1">
                        UTR / Ref: <span className="font-mono font-semibold">{s.upiRef}</span>
                      </p>
                    )}
                  </div>
                  <span className="text-xl font-extrabold tabular-nums text-brand-700">
                    {formatPaiseToRupees(s.amountPaise)}
                  </span>
                </div>

                {/* UPI Handoff Controls for Payer */}
                {isPayer && s.status !== 'CONFIRMED' && (
                  <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200/80 space-y-3">
                    {s.payeeUpiId ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs">
                          <span className="text-stone-500">Pay to UPI ID: </span>
                          <strong className="font-mono text-stone-800">{s.payeeUpiId}</strong>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => copyUpi(s.payeeUpiId!, s.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-semibold"
                          >
                            {copiedId === s.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            Copy UPI
                          </button>
                          {s.upiLink && (
                            <>
                              <button
                                onClick={() => setQrSettlement(s)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-semibold"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                QR
                              </button>
                              <a
                                href={s.upiLink}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                              >
                                Pay via UPI App
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-600 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-600" />
                        Host ({s.payeeName}) has not saved a UPI ID yet. Pay via cash or ask them for their UPI ID, then mark paid below.
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={upiRefInputs[s.id] ?? ''}
                        onChange={(e) =>
                          setUpiRefInputs((prev) => ({ ...prev, [s.id]: e.target.value }))
                        }
                        placeholder="Optional UPI UTR / Reference number"
                        className="flex-1 px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                      />
                      <button
                        onClick={() => handleClaim(s.id)}
                        className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                      >
                        {s.status === 'CLAIMED_PAID' ? 'Update Payment Claim' : "I've Paid"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Host Confirmation Controls */}
                {isPayee && s.status !== 'CONFIRMED' && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-100">
                    <button
                      onClick={() => handleDispute(s.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Dispute
                    </button>
                    <button
                      onClick={() => handleConfirm(s.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirm Received
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {room?.status === 'SETTLED' && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold text-center">
          All reimbursements confirmed! This group order is completely settled.
        </div>
      )}

      {/* UPI QR Modal */}
      {qrSettlement?.upiLink && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xs w-full p-6 text-center space-y-4">
            <h3 className="font-extrabold text-lg">
              Pay {formatPaiseToRupees(qrSettlement.amountPaise)}
            </h3>
            <p className="text-xs text-stone-500">
              Scan with GPay, PhonePe, Paytm, or BHIM to pay {qrSettlement.payeeName}
            </p>
            <div className="inline-block p-4 bg-white rounded-xl border border-stone-200">
              <QRCodeSVG value={qrSettlement.upiLink} size={180} />
            </div>
            <p className="text-[11px] font-mono text-stone-500">
              {qrSettlement.payeeUpiId}
            </p>
            <button
              onClick={() => setQrSettlement(null)}
              className="w-full py-2.5 rounded-xl bg-stone-100 text-stone-800 text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
