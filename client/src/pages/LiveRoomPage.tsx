import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  formatPaiseToRupees,
  type FeeSplitMode,
  type MenuItemDTO,
} from '@splitbite/shared';
import {
  Check,
  Copy,
  Lock,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Share2,
  Trash2,
  Unlock,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { RoomStatusBadge } from '../components/StatusBadge';
import { VegBadge } from '../components/VegBadge';
import { useRoomSocket } from '../hooks/useRoomSocket';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useRoomStore } from '../store/roomStore';

export function LiveRoomPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { room, onlineUserIds, setRoom, setOnlineUserIds } = useRoomStore();

  const { connected } = useRoomSocket(code);

  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Add-item modal state
  const [selectedItem, setSelectedItem] = useState<MenuItemDTO | null>(null);
  const [selectedCustomizations, setSelectedCustomizations] = useState<
    Record<string, string>
  >({});
  const [itemQty, setItemQty] = useState(1);
  const [itemNotes, setItemNotes] = useState('');
  const [isShared, setIsShared] = useState(false);
  const [shareWeights, setShareWeights] = useState<Record<string, number>>({});

  const { isLoading, error } = useQuery({
    queryKey: ['room', code],
    queryFn: async () => {
      const data = await api.rooms.get(code!);
      setRoom(data.room);
      setOnlineUserIds(data.onlineUserIds);
      return data.room;
    },
    enabled: !!code && !!user,
  });

  const { data: menuData } = useQuery({
    queryKey: ['restaurant-menu', room?.restaurantId],
    queryFn: () => api.restaurants.menu(room!.restaurantId),
    enabled: !!room?.restaurantId,
  });

  useEffect(() => {
    if (room?.appliedCouponCode) {
      setCouponInput(room.appliedCouponCode);
    }
  }, [room?.appliedCouponCode]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#EFECE6] p-6 text-center">
        <p className="font-bold">Sign in or enter as guest to view this room</p>
        <Link
          to={`/join/${code}`}
          className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
        >
          Join Room {code}
        </Link>
      </div>
    );
  }

  if (isLoading && !room) {
    return <div className="h-96 rounded-2xl bg-white border border-[#EFECE6] animate-pulse" />;
  }

  if (error || !room) {
    return (
      <div className="bg-white rounded-2xl border border-[#EFECE6] p-8 text-center">
        <p className="text-red-600 font-semibold">
          {error instanceof Error ? error.message : 'Unable to load room'}
        </p>
        <Link to="/dashboard" className="text-sm text-brand-600 underline mt-2 inline-block">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const isHost = room.hostId === user.id;
  const isOpen = room.status === 'OPEN';
  const inviteUrl = `${window.location.origin}/join/${room.code}`;
  const onlineSet = new Set(onlineUserIds);

  const itemsSubtotal = room.items.reduce(
    (sum, i) => sum + i.unitPricePaise * i.quantity,
    0,
  );
  const estimatedTotal =
    itemsSubtotal +
    room.taxTotalPaise +
    room.deliveryFeePaise +
    room.packagingFeePaise +
    room.platformFeePaise -
    room.discountTotalPaise;

  const copyInvite = async () => {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openAddModal = (item: MenuItemDTO) => {
    const defaults: Record<string, string> = {};
    item.customizations?.forEach((g) => {
      if (g.required && g.options[0]) {
        defaults[g.groupName] = g.options[0].name;
      }
    });
    const weights: Record<string, number> = {};
    room.participants.forEach((p) => {
      weights[p.userId] = 1;
    });
    setSelectedCustomizations(defaults);
    setShareWeights(weights);
    setItemQty(1);
    setItemNotes('');
    setIsShared(false);
    setSelectedItem(item);
  };

  const handleAddItem = async () => {
    if (!selectedItem) return;
    setActionError(null);
    setBusy(true);
    try {
      const customizations = Object.entries(selectedCustomizations).map(
        ([groupName, optionName]) => ({ groupName, optionName }),
      );
      const shares = isShared
        ? Object.entries(shareWeights)
            .filter(([, w]) => w > 0)
            .map(([participantId, weight]) => ({ participantId, weight }))
        : undefined;

      const { room: updated } = await api.rooms.addItem(room.code, {
        externalItemId: selectedItem.id,
        quantity: itemQty,
        customizations,
        notes: itemNotes.trim() || null,
        isShared: Boolean(isShared && shares && shares.length > 0),
        shares,
        clientRequestId: crypto.randomUUID(),
      });
      setRoom(updated);
      setSelectedItem(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add item');
    } finally {
      setBusy(false);
    }
  };

  const handleQtyChange = async (itemId: string, nextQty: number) => {
    setActionError(null);
    try {
      if (nextQty <= 0) {
        const { room: updated } = await api.rooms.removeItem(room.code, itemId);
        setRoom(updated);
      } else {
        const { room: updated } = await api.rooms.updateItem(room.code, itemId, {
          quantity: nextQty,
        });
        setRoom(updated);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update item');
    }
  };

  const handleApplyCoupon = async () => {
    setActionError(null);
    try {
      const { room: updated } = await api.rooms.updateSettings(room.code, {
        couponCode: couponInput.trim() || null,
      });
      setRoom(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update coupon');
    }
  };

  const handleFeeModeChange = async (feeSplitMode: FeeSplitMode) => {
    setActionError(null);
    try {
      const { room: updated } = await api.rooms.updateSettings(room.code, {
        feeSplitMode,
      });
      setRoom(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update fee split');
    }
  };

  const handleToggleLock = async () => {
    setActionError(null);
    setBusy(true);
    try {
      const { room: updated } = isOpen
        ? await api.rooms.lock(room.code)
        : await api.rooms.unlock(room.code);
      setRoom(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update room lock');
    } finally {
      setBusy(false);
    }
  };

  const menuItems = menuData?.items ?? [];
  const categories = [...new Set(menuItems.map((m) => m.category))];

  return (
    <div className="space-y-6">
      {/* Room Header */}
      <section className="bg-white rounded-2xl border border-[#EFECE6] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 font-mono text-xs font-bold border border-brand-100">
                {room.code}
              </span>
              <RoomStatusBadge status={room.status} />
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  connected ? 'text-emerald-600' : 'text-stone-400'
                }`}
              >
                {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                {connected ? 'Live Sync' : 'Connecting...'}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold mt-2">{room.restaurantName}</h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Hosted by <strong>{room.hostName}</strong> · Fee split:{' '}
              <strong>{room.feeSplitMode === 'EQUAL' ? 'Equal' : 'Proportional'}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={copyInvite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 text-stone-800 text-xs font-semibold hover:bg-stone-200"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Link' : 'Copy Invite'}
            </button>
            <button
              onClick={() => setShowQr(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 text-stone-800 text-xs font-semibold hover:bg-stone-200"
            >
              <QrCode className="w-3.5 h-3.5" />
              QR
            </button>
            {(room.status === 'ORDERED' || room.status === 'SETTLED') && (
              <Link
                to={`/rooms/${room.code}/settlements`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                View Settlements
              </Link>
            )}
          </div>
        </div>

        {/* Participants strip */}
        <div className="mt-4 pt-4 border-t border-stone-100 flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-stone-500 flex items-center gap-1 mr-1">
            <Users className="w-3.5 h-3.5" />
            Squad ({room.participants.length}):
          </span>
          {room.participants.map((p) => {
            const isOnline = onlineSet.has(p.userId);
            return (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-stone-200 text-xs font-medium"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOnline ? 'bg-emerald-500' : 'bg-stone-300'
                  }`}
                />
                {p.name}
                {p.role === 'HOST' && (
                  <span className="text-[10px] font-bold text-brand-600">HOST</span>
                )}
              </span>
            );
          })}
        </div>
      </section>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {actionError}
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Menu Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Menu</h2>
            {!isOpen && (
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                Cart is locked — menu is read-only
              </span>
            )}
          </div>

          {categories.map((cat) => (
            <div key={cat} className="space-y-2.5">
              <h3 className="text-sm font-bold text-stone-700">{cat}</h3>
              <div className="space-y-2.5">
                {menuItems
                  .filter((m) => m.category === cat)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-[#EFECE6] p-4 flex items-start justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <VegBadge isVeg={item.isVeg} />
                          <span className="font-bold text-sm">{item.name}</span>
                        </div>
                        <p className="text-xs text-stone-500 mt-1">{item.description}</p>
                        <p className="font-bold text-sm tabular-nums mt-2">
                          {formatPaiseToRupees(item.pricePaise)}
                        </p>
                      </div>
                      <button
                        disabled={!isOpen}
                        onClick={() => openAddModal(item)}
                        className="shrink-0 px-3.5 py-2 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold hover:bg-brand-100 disabled:opacity-40"
                      >
                        + Add
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        {/* Live Shared Cart Column */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#EFECE6] p-5 sticky top-20 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Live Group Cart</h2>
            <span className="text-xs font-semibold text-stone-500">
              {room.items.length} item{room.items.length === 1 ? '' : 's'}
            </span>
          </div>

          {room.items.length === 0 ? (
            <div className="py-10 text-center text-sm text-stone-400 border border-dashed border-stone-200 rounded-xl">
              Cart is empty. Add dishes from the menu!
            </div>
          ) : (
            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
              {room.items.map((item) => {
                const canModify =
                  isOpen && (item.addedById === user.id || isHost);
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200/70 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#1C1917]">{item.name}</div>
                        <div className="text-[11px] text-stone-500">
                          Added by <strong>{item.addedByName}</strong>
                          {item.isShared && (
                            <span className="ml-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 font-semibold">
                              <Share2 className="w-2.5 h-2.5" />
                              Shared ({item.shares.length})
                            </span>
                          )}
                        </div>
                        {item.customizations.length > 0 && (
                          <div className="text-[11px] text-stone-500 mt-0.5">
                            {item.customizations.map((c) => c.optionName).join(', ')}
                          </div>
                        )}
                      </div>
                      <span className="font-bold text-sm tabular-nums">
                        {formatPaiseToRupees(item.unitPricePaise * item.quantity)}
                      </span>
                    </div>

                    {canModify && (
                      <div className="flex items-center justify-between pt-1">
                        <div className="inline-flex items-center gap-1 bg-white border border-stone-200 rounded-lg px-1 py-0.5">
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity - 1)}
                            className="p-1 text-stone-600 hover:text-stone-900"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold px-2 tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                            className="p-1 text-stone-600 hover:text-stone-900"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          onClick={() => handleQtyChange(item.id, 0)}
                          className="text-stone-400 hover:text-red-600 p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Host Controls: Coupon + Fee Split */}
          {isHost && (room.status === 'OPEN' || room.status === 'LOCKED') && (
            <div className="pt-3 border-t border-stone-100 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon (CAMPUS80, HOSTEL50, SPLIT10)"
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-xs font-mono uppercase"
                />
                <button
                  onClick={handleApplyCoupon}
                  className="px-3.5 py-2 rounded-xl bg-stone-800 text-white text-xs font-semibold hover:bg-stone-900"
                >
                  Apply
                </button>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-600">Fee Split:</span>
                <div className="inline-flex rounded-lg border border-stone-200 p-0.5 bg-stone-50">
                  {(['PROPORTIONAL', 'EQUAL'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => handleFeeModeChange(m)}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        room.feeSplitMode === m
                          ? 'bg-white shadow-sm text-brand-700'
                          : 'text-stone-500'
                      }`}
                    >
                      {m === 'PROPORTIONAL' ? 'Proportional' : 'Equal'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Summary */}
          <div className="pt-3 border-t border-stone-100 space-y-1.5 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Items Subtotal</span>
              <span className="tabular-nums font-medium">{formatPaiseToRupees(itemsSubtotal)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>GST + Delivery + Packaging + Platform</span>
              <span className="tabular-nums font-medium">
                {formatPaiseToRupees(
                  room.taxTotalPaise +
                    room.deliveryFeePaise +
                    room.packagingFeePaise +
                    room.platformFeePaise,
                )}
              </span>
            </div>
            {room.discountTotalPaise > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount ({room.appliedCouponCode})</span>
                <span className="tabular-nums">-{formatPaiseToRupees(room.discountTotalPaise)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold pt-2 border-t border-stone-100">
              <span>Estimated Total</span>
              <span className="tabular-nums text-brand-700">
                {formatPaiseToRupees(estimatedTotal)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            {isHost && (room.status === 'OPEN' || room.status === 'LOCKED') && (
              <button
                disabled={busy || (isOpen && room.items.length === 0)}
                onClick={handleToggleLock}
                className="w-full py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-800 text-xs font-bold hover:bg-stone-100 disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {isOpen ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                {isOpen ? 'Lock Cart for Billing' : 'Unlock Cart to Edit'}
              </button>
            )}

            <button
              onClick={() => navigate(`/rooms/${room.code}/bill`)}
              disabled={room.items.length === 0}
              className="w-full py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-40 inline-flex items-center justify-center gap-2"
            >
              <Receipt className="w-4 h-4" />
              View Transparent Split
            </button>
          </div>
        </div>
      </div>

      {/* Add Item Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-extrabold text-lg">{selectedItem.name}</h3>
                <p className="text-sm font-bold text-brand-600 tabular-nums">
                  {formatPaiseToRupees(selectedItem.pricePaise)}
                </p>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-stone-400 hover:text-stone-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {selectedItem.customizations?.map((grp) => (
              <div key={grp.groupName} className="space-y-1.5">
                <p className="text-xs font-bold text-stone-700">{grp.groupName}</p>
                <div className="space-y-1">
                  {grp.options.map((opt) => (
                    <label
                      key={opt.name}
                      className="flex items-center justify-between p-2 rounded-xl border border-stone-200 text-xs cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={grp.groupName}
                          checked={selectedCustomizations[grp.groupName] === opt.name}
                          onChange={() =>
                            setSelectedCustomizations((prev) => ({
                              ...prev,
                              [grp.groupName]: opt.name,
                            }))
                          }
                        />
                        {opt.name}
                      </span>
                      <span className="tabular-nums text-stone-500">
                        {opt.pricePaise > 0 ? `+${formatPaiseToRupees(opt.pricePaise)}` : 'Included'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700">Quantity</span>
              <div className="inline-flex items-center gap-2 border border-stone-200 rounded-xl px-2 py-1">
                <button
                  type="button"
                  onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                  className="p-1"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-sm font-bold tabular-nums px-2">{itemQty}</span>
                <button
                  type="button"
                  onClick={() => setItemQty((q) => Math.min(20, q + 1))}
                  className="p-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Share toggle */}
            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2.5">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs font-bold text-stone-800">
                  Split this dish with others?
                </span>
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                />
              </label>

              {isShared && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-stone-500">
                    Set share weights (0 = not sharing, 1 = equal, 2 = double share):
                  </p>
                  {room.participants.map((p) => (
                    <div key={p.userId} className="flex items-center justify-between text-xs">
                      <span>{p.name}</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={shareWeights[p.userId] ?? 1}
                        onChange={(e) =>
                          setShareWeights((prev) => ({
                            ...prev,
                            [p.userId]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-16 px-2 py-1 rounded-lg border border-stone-200 text-right tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <input
              type="text"
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
              placeholder="Optional cooking note (e.g. extra spicy)"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
            />

            <button
              disabled={busy}
              onClick={handleAddItem}
              className="w-full py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
            >
              {busy ? 'Adding...' : 'Add to Group Cart'}
            </button>
          </div>
        </div>
      )}

      {/* QR Invite Modal */}
      {showQr && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xs w-full p-6 text-center space-y-4">
            <h3 className="font-extrabold text-lg">Scan to Join Room</h3>
            <div className="inline-block p-4 bg-white rounded-xl border border-stone-200">
              <QRCodeSVG value={inviteUrl} size={180} />
            </div>
            <p className="font-mono text-sm font-bold tracking-widest text-brand-700">
              {room.code}
            </p>
            <button
              onClick={() => setShowQr(false)}
              className="w-full py-2.5 rounded-xl bg-stone-100 text-stone-800 text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
