import { useQuery } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { api } from '../services/api';

export function DemoModeBanner() {
  const { data } = useQuery({
    queryKey: ['health'],
    queryFn: api.health,
    staleTime: 60_000,
    retry: 1,
  });

  if (data?.provider?.mode === 'live') {
    return null;
  }

  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs sm:text-sm">
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 text-center font-medium">
        <Info className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          <strong>DEMO MODE</strong> — Simulated restaurant data and checkout (no real Swiggy order is placed)
        </span>
      </div>
    </div>
  );
}
