import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, PlusCircle, Users, UtensilsCrossed } from 'lucide-react';
import { RoomStatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';

export function HomeDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data: activeData, isLoading } = useQuery({
    queryKey: ['activeRooms'],
    queryFn: api.rooms.active,
    enabled: !!user,
  });

  const activeRooms = activeData?.rooms ?? [];

  return (
    <div className="space-y-8">
      {/* Greeting + Quick Actions */}
      <section className="bg-white rounded-2xl border border-[#EFECE6] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">
            Hey, {user?.name || 'Student'}!
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Start a group food room or hop into an active squad order.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/rooms/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            Create Group Room
          </Link>
          <Link
            to="/join"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-100 text-stone-800 text-sm font-semibold hover:bg-stone-200 transition-colors"
          >
            <Users className="w-4 h-4" />
            Join with Code
          </Link>
        </div>
      </section>

      {/* Active Group Sessions */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Active Group Sessions</h2>
          <Link to="/history" className="text-xs font-semibold text-brand-600 hover:underline">
            View Order History
          </Link>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />
            ))}
          </div>
        ) : activeRooms.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EFECE6] p-8 text-center">
            <UtensilsCrossed className="w-8 h-8 text-stone-300 mx-auto mb-3" />
            <h3 className="font-bold text-stone-800">No active group orders yet</h3>
            <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
              Browse demo restaurants to start a new order room, or enter an invite code from a friend.
            </p>
            <Link
              to="/restaurants"
              className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-brand-50 text-brand-700 text-sm font-semibold hover:bg-brand-100"
            >
              Browse Restaurants
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {activeRooms.map((room) => (
              <Link
                key={room.id}
                to={
                  room.status === 'ORDERED' || room.status === 'SETTLED'
                    ? `/rooms/${room.code}/settlements`
                    : `/rooms/${room.code}`
                }
                className="bg-white rounded-2xl border border-[#EFECE6] p-5 hover:border-brand-300 transition-colors block"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-bold text-brand-600">
                      CODE: {room.code}
                    </p>
                    <h3 className="font-bold text-base mt-0.5">{room.restaurantName}</h3>
                  </div>
                  <RoomStatusBadge status={room.status} />
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-stone-500">
                  <span>
                    Host: <strong className="text-stone-700">{room.hostName}</strong>
                  </span>
                  <span>
                    {room.participants.length} participant{room.participants.length === 1 ? '' : 's'} ·{' '}
                    {room.items.length} item{room.items.length === 1 ? '' : 's'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
