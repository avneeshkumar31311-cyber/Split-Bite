import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { FeeSplitMode } from '@splitbite/shared';
import { formatPaiseToRupees } from '@splitbite/shared';
import { Star, Clock } from 'lucide-react';
import { api } from '../services/api';

export function CreateRoomPage() {
  const [params] = useSearchParams();
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(
    params.get('restaurantId') || 'demo-rest-1',
  );
  const [feeSplitMode, setFeeSplitMode] = useState<FeeSplitMode>('PROPORTIONAL');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['restaurants'],
    queryFn: () => api.restaurants.list(),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { room } = await api.rooms.create({
        restaurantId: selectedRestaurantId,
        feeSplitMode,
      });
      navigate(`/rooms/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#EFECE6] p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Create a Group Order Room</h1>
      <p className="text-sm text-stone-500 mt-1">
        Pick a restaurant and choose how delivery & packaging fees should be split.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleCreate} className="mt-6 space-y-6">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-2">
            Select Restaurant
          </label>
          {isLoading ? (
            <div className="h-32 rounded-xl bg-stone-100 animate-pulse" />
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {(data?.restaurants ?? []).map((r) => {
                const active = selectedRestaurantId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRestaurantId(r.id)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      active
                        ? 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="font-bold text-sm text-[#1C1917]">{r.name}</div>
                    <div className="text-xs text-stone-500 mt-0.5 truncate">
                      {r.cuisines.join(', ')}
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-xs text-stone-600">
                      {r.rating && (
                        <span className="flex items-center gap-1 font-semibold text-emerald-700">
                          <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                          {r.rating}
                        </span>
                      )}
                      {r.deliveryTimeMinutes && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {r.deliveryTimeMinutes}m
                        </span>
                      )}
                      <span>{formatPaiseToRupees(r.costForTwoPaise)} for 2</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-2">
            Delivery, Packaging & Platform Fee Split
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFeeSplitMode('PROPORTIONAL')}
              className={`p-3.5 rounded-xl border text-left ${
                feeSplitMode === 'PROPORTIONAL'
                  ? 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600'
                  : 'border-stone-200'
              }`}
            >
              <div className="font-bold text-sm">Proportional to Order</div>
              <div className="text-xs text-stone-500 mt-0.5">
                Larger orders pay a proportional share of fees.
              </div>
            </button>
            <button
              type="button"
              onClick={() => setFeeSplitMode('EQUAL')}
              className={`p-3.5 rounded-xl border text-left ${
                feeSplitMode === 'EQUAL'
                  ? 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600'
                  : 'border-stone-200'
              }`}
            >
              <div className="font-bold text-sm">Split Equally</div>
              <div className="text-xs text-stone-500 mt-0.5">
                Every participant pays the exact same delivery/platform fee.
              </div>
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Creating Room...' : 'Create Room & Get Invite Code'}
        </button>
      </form>
    </div>
  );
}
