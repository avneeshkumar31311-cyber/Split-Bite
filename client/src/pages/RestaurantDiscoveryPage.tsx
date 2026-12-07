import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { formatPaiseToRupees } from '@splitbite/shared';
import { Clock, MapPin, Search, Star } from 'lucide-react';
import { api } from '../services/api';

const CUISINES = ['All', 'Pizza', 'Biryani', 'Rolls', 'Momos', 'Burgers', 'North Indian', 'Beverages'];

export function RestaurantDiscoveryPage() {
  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState('All');

  const { data, isLoading } = useQuery({
    queryKey: ['restaurants', query, cuisine],
    queryFn: () => api.restaurants.list(query, cuisine),
  });

  const restaurants = data?.restaurants ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Discover Restaurants</h1>
          <p className="text-sm text-stone-500">
            {data?.meta?.sourceLabel || 'Browse menus and start a group order'}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pizza, biryani, area..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {CUISINES.map((c) => (
          <button
            key={c}
            onClick={() => setCuisine(c)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              cuisine === c
                ? 'bg-brand-600 text-white'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EFECE6] p-10 text-center text-sm text-stone-500">
          No restaurants matched your search.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {restaurants.map((r) => (
            <Link
              key={r.id}
              to={`/restaurants/${r.id}`}
              className="bg-white rounded-2xl border border-[#EFECE6] p-5 hover:border-brand-300 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-lg text-[#1C1917]">{r.name}</h2>
                  {r.isVegOnly && (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      PURE VEG
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-500 mt-1">{r.cuisines.join(' · ')}</p>
                <p className="text-xs text-stone-400 mt-2 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {r.area}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
                <span className="flex items-center gap-1 font-semibold text-emerald-700">
                  <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                  {r.rating ?? 'N/A'}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {r.deliveryTimeMinutes ?? '--'} mins
                </span>
                <span className="font-medium">
                  {formatPaiseToRupees(r.costForTwoPaise)} for 2
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
