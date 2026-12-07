import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { formatPaiseToRupees } from '@splitbite/shared';
import { ArrowRight, Clock, MapPin, PlusCircle, Star } from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';

export function RestaurantDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);

  const { data, isLoading, error } = useQuery({
    queryKey: ['restaurant', id],
    queryFn: () => api.restaurants.get(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <div className="h-48 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />;
  }

  if (error || !data?.restaurant) {
    return (
      <div className="bg-white rounded-2xl border border-[#EFECE6] p-8 text-center">
        <p className="text-red-600 font-semibold">Restaurant not found</p>
        <Link to="/restaurants" className="text-sm text-brand-600 underline mt-2 inline-block">
          Back to Restaurants
        </Link>
      </div>
    );
  }

  const r = data.restaurant;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-[#EFECE6] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              {data.meta.sourceLabel}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">{r.name}</h1>
            <p className="text-sm text-stone-500 mt-1">{r.cuisines.join(' · ')}</p>
            <p className="text-xs text-stone-400 mt-2 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {r.area}
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {r.rating && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold flex items-center gap-1">
                <Star className="w-4 h-4 fill-emerald-600 text-emerald-600" />
                {r.rating}
              </span>
            )}
            {r.deliveryTimeMinutes && (
              <span className="text-stone-600 flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {r.deliveryTimeMinutes} mins
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-stone-100 flex flex-wrap gap-3">
          <Link
            to={
              user
                ? `/rooms/create?restaurantId=${r.id}`
                : `/guest?redirect=/rooms/create?restaurantId=${r.id}`
            }
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
          >
            <PlusCircle className="w-4 h-4" />
            Start Group Order Here
          </Link>
          <Link
            to={`/restaurants/${r.id}/menu`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-stone-100 text-stone-800 text-sm font-semibold hover:bg-stone-200"
          >
            Browse Full Menu
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <p className="mt-4 text-xs text-stone-400">
          Average cost for two: {formatPaiseToRupees(r.costForTwoPaise)}
        </p>
      </div>
    </div>
  );
}
