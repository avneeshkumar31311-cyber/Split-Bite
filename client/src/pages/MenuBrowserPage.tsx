import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { formatPaiseToRupees } from '@splitbite/shared';
import { PlusCircle } from 'lucide-react';
import { VegBadge } from '../components/VegBadge';
import { api } from '../services/api';

export function MenuBrowserPage() {
  const { id } = useParams<{ id: string }>();
  const [vegOnly, setVegOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['restaurant-menu', id],
    queryFn: () => api.restaurants.menu(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <div className="h-64 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />;
  }

  const restaurant = data?.restaurant;
  const items = (data?.items ?? []).filter((i) => (!vegOnly ? true : i.isVeg));
  const categories = [...new Set(items.map((i) => i.category))];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-[#EFECE6] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">{restaurant?.name || 'Menu'}</h1>
          <p className="text-xs text-stone-500 mt-0.5">{data?.meta?.sourceLabel}</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            Veg Only
          </label>
          <Link
            to={`/rooms/create?restaurantId=${id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
          >
            <PlusCircle className="w-4 h-4" />
            Order as Group
          </Link>
        </div>
      </div>

      {categories.map((cat) => (
        <section key={cat} className="space-y-3">
          <h2 className="text-base font-bold text-stone-800">{cat}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {items
              .filter((i) => i.category === cat)
              .map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#EFECE6] p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <VegBadge isVeg={item.isVeg} />
                      <h3 className="font-bold text-sm">{item.name}</h3>
                    </div>
                    <p className="text-xs text-stone-500 mt-1.5">{item.description}</p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-stone-100 flex items-center justify-between">
                    <span className="font-bold text-sm tabular-nums">
                      {formatPaiseToRupees(item.pricePaise)}
                    </span>
                    {item.customizations && item.customizations.length > 0 && (
                      <span className="text-[11px] text-stone-400">Customizable</span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
