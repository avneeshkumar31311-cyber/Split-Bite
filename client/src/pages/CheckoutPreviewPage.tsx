import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatPaiseToRupees } from '@splitbite/shared';
import { AlertTriangle, ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useRoomStore } from '../store/roomStore';

export function CheckoutPreviewPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { setRoom, setFinalizedData } = useRoomStore();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: roomData, refetch: refetchRoom } = useQuery({
    queryKey: ['room', code],
    queryFn: () => api.rooms.get(code!),
    enabled: !!code,
  });

  const { data: billData } = useQuery({
    queryKey: ['bill-preview', code],
    queryFn: () => api.rooms.previewBill(code!),
    enabled: !!code,
  });

  const room = roomData?.room;
  const breakdown = billData?.breakdown;
  const isHost = room?.hostId === user?.id;

  if (!room || !breakdown) {
    return <div className="h-64 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />;
  }

  const handleLockFirst = async () => {
    setError(null);
    setBusy(true);
    try {
      const { room: locked } = await api.rooms.lock(room.code);
      setRoom(locked);
      await refetchRoom();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to lock room');
    } finally {
      setBusy(false);
    }
  };

  const handleFinalize = async () => {
    setError(null);
    setBusy(true);
    try {
      const result = await api.rooms.finalizeBill(room.code);
      setFinalizedData(result.room, result.snapshot, result.settlements);
      navigate(`/rooms/${room.code}/settlements`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to finalize order');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        to={`/rooms/${room.code}/bill`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Bill Breakdown
      </Link>

      <div className="bg-white rounded-2xl border border-[#EFECE6] p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold">Checkout Preview</h1>
          <p className="text-sm text-stone-500 mt-1">
            Review the final quote for <strong>{room.restaurantName}</strong> before locking an immutable bill snapshot.
          </p>
        </div>

        {room.dataSource === 'DEMO' && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Simulated Demo Checkout:</strong> Finalizing this order saves an immutable BillSnapshot and generates UPI reimbursement trackers, but does <strong>not</strong> place a real Swiggy order or charge any card.
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-2 text-sm border-y border-stone-100 py-4">
          <div className="flex justify-between">
            <span className="text-stone-600">Food Subtotal ({room.items.length} items)</span>
            <span className="tabular-nums font-medium">
              {formatPaiseToRupees(breakdown.subtotalPaise)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-600">Tax (GST)</span>
            <span className="tabular-nums font-medium">
              {formatPaiseToRupees(breakdown.taxTotalPaise)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-600">Delivery + Packaging + Platform</span>
            <span className="tabular-nums font-medium">
              {formatPaiseToRupees(
                breakdown.deliveryFeePaise +
                  breakdown.packagingFeePaise +
                  breakdown.platformFeePaise,
              )}
            </span>
          </div>
          {breakdown.discountTotalPaise > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span className="tabular-nums font-medium">
                -{formatPaiseToRupees(breakdown.discountTotalPaise)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-lg font-extrabold pt-2 border-t border-stone-100">
            <span>Final Checkout Total</span>
            <span className="tabular-nums text-brand-700">
              {formatPaiseToRupees(breakdown.grandTotalPaise)}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Reimbursements to be Generated
          </h2>
          {breakdown.participants
            .filter((p) => p.participantId !== room.hostId && p.totalPaise > 0)
            .map((p) => (
              <div
                key={p.participantId}
                className="flex justify-between text-sm px-3 py-2 rounded-xl bg-[#FAF8F5]"
              >
                <span>
                  <strong>{p.name}</strong> owes {room.hostName}
                </span>
                <span className="font-bold tabular-nums">
                  {formatPaiseToRupees(p.totalPaise)}
                </span>
              </div>
            ))}
        </div>

        {!isHost ? (
          <p className="text-sm text-stone-500 text-center">
            Only the host ({room.hostName}) can finalize this order.
          </p>
        ) : room.status === 'OPEN' ? (
          <button
            disabled={busy}
            onClick={handleLockFirst}
            className="w-full py-3.5 rounded-xl bg-amber-600 text-white font-semibold text-sm hover:bg-amber-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            {busy ? 'Locking Cart...' : 'Step 1: Lock Cart Before Finalizing'}
          </button>
        ) : room.status === 'LOCKED' ? (
          <button
            disabled={busy}
            onClick={handleFinalize}
            className="w-full py-3.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            {busy ? 'Finalizing...' : 'Confirm & Finalize Group Order'}
          </button>
        ) : (
          <Link
            to={`/rooms/${room.code}/settlements`}
            className="block text-center w-full py-3.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm"
          >
            Order Already Finalized — View Settlements
          </Link>
        )}
      </div>
    </div>
  );
}
