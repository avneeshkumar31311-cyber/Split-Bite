import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';

export function JoinRoomPage() {
  const { code: paramCode } = useParams();
  const [code, setCode] = useState((paramCode || '').toUpperCase());
  const [guestName, setGuestName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { user, setSession } = useAuthStore();
  const navigate = useNavigate();

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (!user) {
        if (!guestName.trim() || guestName.trim().length < 2) {
          throw new Error('Please enter your display name (at least 2 characters)');
        }
        const { token, user: guestUser } = await api.auth.guest({
          name: guestName.trim(),
        });
        setSession(token, guestUser);
      }

      const { room } = await api.rooms.join(code);
      navigate(`/rooms/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-8 bg-white rounded-2xl border border-[#EFECE6] p-6 sm:p-8 shadow-sm">
      <h1 className="text-2xl font-extrabold">Join a Group Order</h1>
      <p className="text-sm text-stone-500 mt-1">
        Enter the 8-character room code shared by your host.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleJoin} className="mt-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            Room Code
          </label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. DEMO8800"
            maxLength={10}
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 font-mono uppercase tracking-widest text-base focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {!user && (
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Your Display Name (Guest)
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Priya"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Joining...' : 'Join Order Room'}
        </button>
      </form>
    </div>
  );
}
