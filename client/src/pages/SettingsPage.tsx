import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, LogOut } from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';

export function SettingsPage() {
  const { user, clearSession } = useAuthStore();
  const navigate = useNavigate();

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: api.health,
  });

  const handleLogout = () => {
    clearSession();
    navigate('/');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-[#EFECE6] p-6 space-y-4">
        <h1 className="text-2xl font-extrabold">Settings</h1>

        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-1 text-sm">
          <p className="font-bold">Provider Status</p>
          <p className="text-stone-600 text-xs">
            Active Mode: <strong>{health?.provider?.sourceLabel || 'Demo Mode'}</strong>
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2 text-xs text-stone-600">
          <div className="flex items-center gap-2 font-bold text-stone-800 text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Privacy & Security Notice
          </div>
          <p>
            SplitBite is a financial transparency layer—it is not a wallet, escrow service, or payment gateway.
            UPI links open your installed UPI app directly, and hosts manually confirm receipt.
          </p>
        </div>

        {user && (
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        )}
      </div>
    </div>
  );
}
