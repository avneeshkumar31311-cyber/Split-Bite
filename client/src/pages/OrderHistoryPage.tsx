import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { formatPaiseToRupees } from '@splitbite/shared';
import { Receipt } from 'lucide-react';
import { RoomStatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';

export function OrderHistoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['history'],
    queryFn: api.history.list,
  });

  const orders = data?.orders ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Order History</h1>
        <p className="text-sm text-stone-500 mt-1">
          View past group food orders, immutable bill snapshots, and settlement status.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EFECE6] p-10 text-center">
          <Receipt className="w-8 h-8 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">No order history yet</p>
          <p className="text-xs text-stone-500 mt-1">
            Orders you host or join will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(({ room, snapshot, settlements }) => {
            const confirmed = settlements.filter((s) => s.status === 'CONFIRMED').length;
            return (
              <Link
                key={room.id}
                to={`/history/${room.code}`}
                className="bg-white rounded-2xl border border-[#EFECE6] p-5 hover:border-brand-300 transition-colors flex flex-wrap items-center justify-between gap-4 block"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand-600">
                      {room.code}
                    </span>
                    <RoomStatusBadge status={room.status} />
                  </div>
                  <h2 className="font-bold text-base mt-1">{room.restaurantName}</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {new Date(room.createdAt).toLocaleDateString('en-IN', {
                      dateStyle: 'medium',
                    })}{' '}
                    · {room.participants.length} participants
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-lg font-extrabold tabular-nums">
                    {snapshot ? formatPaiseToRupees(snapshot.grandTotalPaise) : 'Draft'}
                  </p>
                  {settlements.length > 0 && (
                    <p className="text-xs text-stone-500">
                      {confirmed}/{settlements.length} settled
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
