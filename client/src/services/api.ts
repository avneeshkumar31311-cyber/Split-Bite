import type {
  BillBreakdownDTO,
  BillSnapshotDTO,
  FeeSplitMode,
  MenuItemDTO,
  OrderQuoteDTO,
  ProviderMeta,
  RestaurantDTO,
  RoomDTO,
  SettlementDTO,
  UserDTO,
} from '@splitbite/shared';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getToken(): string | null {
  try {
    const raw = localStorage.getItem('splitbite_auth');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { token?: string | null } };
    return parsed?.state?.token ?? null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({ ok: false, error: { message: 'Invalid server response' } }));

  if (!res.ok || !json.ok) {
    throw new ApiError(
      res.status,
      json?.error?.message ?? `Request failed (${res.status})`,
      json?.error?.code,
    );
  }

  return json.data as T;
}

export const api = {
  health: () => apiFetch<{ status: string; provider: ProviderMeta }>('/api/health'),

  auth: {
    register: (body: { name: string; email: string; password: string; upiId?: string }) =>
      apiFetch<{ token: string; user: UserDTO }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    login: (body: { email: string; password: string }) =>
      apiFetch<{ token: string; user: UserDTO }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    guest: (body: { name: string; upiId?: string }) =>
      apiFetch<{ token: string; user: UserDTO }>('/api/auth/guest', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    me: () => apiFetch<{ user: UserDTO }>('/api/auth/me'),
    updateProfile: (body: { name?: string; upiId?: string | null }) =>
      apiFetch<{ user: UserDTO }>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    logout: () => apiFetch<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' }),
  },

  restaurants: {
    list: (q?: string, cuisine?: string) => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (cuisine && cuisine !== 'All') params.set('cuisine', cuisine);
      const qs = params.toString();
      return apiFetch<{ restaurants: RestaurantDTO[]; meta: ProviderMeta }>(
        `/api/restaurants${qs ? `?${qs}` : ''}`,
      );
    },
    get: (id: string) =>
      apiFetch<{ restaurant: RestaurantDTO; meta: ProviderMeta }>(`/api/restaurants/${id}`),
    menu: (id: string) =>
      apiFetch<{ restaurant: RestaurantDTO; items: MenuItemDTO[]; meta: ProviderMeta }>(
        `/api/restaurants/${id}/menu`,
      ),
  },

  rooms: {
    active: () => apiFetch<{ rooms: RoomDTO[] }>('/api/rooms/active'),
    create: (body: { restaurantId: string; feeSplitMode: FeeSplitMode }) =>
      apiFetch<{ room: RoomDTO }>('/api/rooms', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    join: (code: string) =>
      apiFetch<{ room: RoomDTO }>('/api/rooms/join', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      }),
    get: (code: string) =>
      apiFetch<{ room: RoomDTO; onlineUserIds: string[] }>(`/api/rooms/${code}`),
    updateSettings: (
      code: string,
      body: { feeSplitMode?: FeeSplitMode; couponCode?: string | null },
    ) =>
      apiFetch<{ room: RoomDTO }>(`/api/rooms/${code}/settings`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    lock: (code: string) =>
      apiFetch<{ room: RoomDTO }>(`/api/rooms/${code}/lock`, { method: 'POST' }),
    unlock: (code: string) =>
      apiFetch<{ room: RoomDTO }>(`/api/rooms/${code}/unlock`, { method: 'POST' }),
    cancel: (code: string) =>
      apiFetch<{ room: RoomDTO }>(`/api/rooms/${code}/cancel`, { method: 'POST' }),
    addItem: (
      code: string,
      body: {
        externalItemId: string;
        quantity: number;
        customizations?: Array<{ groupName: string; optionName: string }>;
        notes?: string | null;
        isShared?: boolean;
        shares?: Array<{ participantId: string; weight: number }>;
        clientRequestId?: string;
      },
    ) =>
      apiFetch<{ room: RoomDTO }>(`/api/rooms/${code}/items`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    updateItem: (
      code: string,
      itemId: string,
      body: {
        quantity?: number;
        notes?: string | null;
        isShared?: boolean;
        shares?: Array<{ participantId: string; weight: number }>;
      },
    ) =>
      apiFetch<{ room: RoomDTO }>(`/api/rooms/${code}/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    removeItem: (code: string, itemId: string) =>
      apiFetch<{ room: RoomDTO }>(`/api/rooms/${code}/items/${itemId}`, {
        method: 'DELETE',
      }),
    previewBill: (code: string) =>
      apiFetch<{ breakdown: BillBreakdownDTO }>(`/api/rooms/${code}/bill/preview`),
    finalizeBill: (code: string) =>
      apiFetch<{
        room: RoomDTO;
        snapshot: BillSnapshotDTO;
        settlements: SettlementDTO[];
        handoff: {
          orderReference: string;
          isSimulated: boolean;
          message: string;
          checkoutUrl?: string;
          meta: ProviderMeta;
        };
      }>(`/api/rooms/${code}/bill/finalize`, { method: 'POST' }),
    getSnapshot: (code: string) =>
      apiFetch<{ snapshot: BillSnapshotDTO }>(`/api/rooms/${code}/bill/snapshot`),
    getSettlements: (code: string) =>
      apiFetch<{ settlements: SettlementDTO[] }>(`/api/rooms/${code}/settlements`),
  },

  settlements: {
    claim: (id: string, upiRef?: string) =>
      apiFetch<{ settlement: SettlementDTO }>(`/api/settlements/${id}/claim`, {
        method: 'POST',
        body: JSON.stringify({ upiRef: upiRef || '' }),
      }),
    confirm: (id: string) =>
      apiFetch<{ settlement: SettlementDTO }>(`/api/settlements/${id}/confirm`, {
        method: 'POST',
      }),
    dispute: (id: string, reason?: string) =>
      apiFetch<{ settlement: SettlementDTO }>(`/api/settlements/${id}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
  },

  history: {
    list: () =>
      apiFetch<{
        orders: Array<{
          room: RoomDTO;
          snapshot: BillSnapshotDTO | null;
          settlements: SettlementDTO[];
        }>;
      }>('/api/history'),
    get: (code: string) =>
      apiFetch<{
        room: RoomDTO;
        snapshot: BillSnapshotDTO | null;
        settlements: SettlementDTO[];
      }>(`/api/history/${code}`),
  },
};

export type { OrderQuoteDTO };
