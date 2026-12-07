import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { formatPaiseToRupees } from '@splitbite/shared';
import { ArrowLeft, Lock } from 'lucide-react';
import { RoomStatusBadge, SettlementStatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';

export function OrderDetailsPage() {
  const { code } = useParams<{ code: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ['history-detail', code],
    queryFn: () => api.history.get(code!),
    enabled: !!code,
  });

  if (isLoading) {
    return <div className="h-64 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />;
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-2xl border border-[#EFECE6] p-8 text-center">
        <p className="text-red-600 font-semibold">Order details not found</p>
        <Link to="/history" className="text-sm text-brand-600 underline mt-2 inline-block">
          Back to History
        </Link>
      </div>
    );
  }

  const { room, snapshot, settlements } = data;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/history"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to History
      </Link>

      <section className="bg-white rounded-2xl border border-[#EFECE6] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-brand-600">{room.code}</span>
              <RoomStatusBadge status={room.status} />
            </div>
            <h1 className="text-2xl font-extrabold mt-1">{room.restaurantName}</h1>
            <p className="text-xs text-stone-500 mt-1">
              Host: {room.hostName} · Created{' '}
              {new Date(room.createdAt).toLocaleString('en-IN')}
            </p>
          </div>
          {snapshot && (
            <div className="text-right">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500">
                <Lock className="w-3 h-3" /> Immutable Snapshot v{snapshot.version}
              </span>
              <p className="text-2xl font-extrabold tabular-nums text-brand-700">
                {formatPaiseToRupees(snapshot.grandTotalPaise)}
              </p>
            </div>
          )}
        </div>
      </section>

      {snapshot && (
        <section className="grid sm:grid-cols-2 gap-4">
          {snapshot.breakdown.participants.map((p) => (
            <div
              key={p.participantId}
              className="bg-white rounded-2xl border border-[#EFECE6] p-5 space-y-2"
            >
              <div className="flex justify-between font-bold">
                <span>{p.name}</span>
                <span className="tabular-nums text-brand-700">
                  {formatPaiseToRupees(p.totalPaise)}
                </span>
              </div>
              <div className="space-y-1 text-xs text-stone-600">
                {p.itemAllocations.map((a, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {a.itemName} {a.isShared ? `(${a.shareFractionLabel})` : ''}
                    </span>
                    <span className="tabular-nums">{formatPaiseToRupees(a.sharePaise)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {settlements.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#EFECE6] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Settlements</h2>
            <Link
              to={`/rooms/${room.code}/settlements`}
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              Manage Settlements →
            </Link>
          </div>
          {settlements.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between text-sm py-2 border-b border-stone-100 last:border-0"
            >
              <span>
                {s.payerName} → {s.payeeName}
              </span>
              <div className="flex items-center gap-3">
                <span className="font-bold tabular-nums">
                  {formatPaiseToRupees(s.amountPaise)}
                </span>
                <SettlementStatusBadge status={s.status} />
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
