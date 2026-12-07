import type {
  BillBreakdownDTO,
  FeeSplitMode,
  ParticipantBillDTO,
  ParticipantItemAllocation,
} from './types/index.js';

export interface SplitParticipantInput {
  participantId: string; // User.id
  name: string;
  upiId?: string | null;
}

export interface SplitItemInput {
  itemId: string;
  name: string;
  addedById: string; // User.id
  unitPricePaise: number;
  quantity: number;
  isShared: boolean;
  shares: Array<{ participantId: string; weight: number }>;
}

export interface SplitChargesInput {
  taxTotalPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  platformFeePaise: number;
  discountTotalPaise: number;
}

export interface SplitEngineInput {
  participants: SplitParticipantInput[];
  items: SplitItemInput[];
  charges: SplitChargesInput;
  feeSplitMode: FeeSplitMode;
}

function assertNonNegInt(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative safe integer (got ${value})`);
  }
}

/**
 * Distribute `totalPaise` across weighted targets using the Largest Remainder Method (Hamilton's method).
 * Uses integer arithmetic (BigInt for intermediate products to prevent overflow) and breaks ties
 * deterministically by `id` ascending.
 *
 * Guaranteed invariant: sum(result.values()) === totalPaise (when totalWeight > 0).
 */
export function distributeByWeights(
  totalPaise: number,
  targets: Array<{ id: string; weight: number }>,
): Map<string, number> {
  assertNonNegInt(totalPaise, 'totalPaise');
  const result = new Map<string, number>();

  if (targets.length === 0) {
    return result;
  }

  for (const t of targets) {
    result.set(t.id, 0);
  }

  const positiveTargets = targets.filter((t) => t.weight > 0);
  if (totalPaise === 0 || positiveTargets.length === 0) {
    return result;
  }

  const totalWeight = positiveTargets.reduce((sum, t) => sum + BigInt(Math.round(t.weight)), 0n);
  if (totalWeight <= 0n) {
    return result;
  }

  const totalBig = BigInt(totalPaise);
  const rows = positiveTargets.map((t) => {
    const w = BigInt(Math.round(t.weight));
    const numerator = totalBig * w;
    const floorVal = Number(numerator / totalWeight);
    const remainder = numerator % totalWeight;
    return {
      id: t.id,
      floorVal,
      remainder,
    };
  });

  let allocated = 0;
  for (const r of rows) {
    allocated += r.floorVal;
    result.set(r.id, r.floorVal);
  }

  const remainingPaise = totalPaise - allocated;
  if (remainingPaise > 0) {
    // Sort descending by remainder, then ascending by id for deterministic tie-breaking
    rows.sort((a, b) => {
      if (b.remainder > a.remainder) return 1;
      if (b.remainder < a.remainder) return -1;
      return a.id.localeCompare(b.id);
    });

    for (let i = 0; i < remainingPaise; i++) {
      const target = rows[i];
      result.set(target.id, (result.get(target.id) ?? 0) + 1);
    }
  }

  return result;
}

/**
 * Deterministic, integer-paise-only bill-splitting engine.
 * Invariant: sum(breakdown.participants.map(p => p.totalPaise)) === breakdown.grandTotalPaise
 */
export function calculateBillBreakdown(input: SplitEngineInput): BillBreakdownDTO {
  const { participants, items, charges, feeSplitMode } = input;

  assertNonNegInt(charges.taxTotalPaise, 'taxTotalPaise');
  assertNonNegInt(charges.deliveryFeePaise, 'deliveryFeePaise');
  assertNonNegInt(charges.packagingFeePaise, 'packagingFeePaise');
  assertNonNegInt(charges.platformFeePaise, 'platformFeePaise');
  assertNonNegInt(charges.discountTotalPaise, 'discountTotalPaise');

  if (participants.length === 0) {
    return {
      subtotalPaise: 0,
      taxTotalPaise: 0,
      deliveryFeePaise: 0,
      packagingFeePaise: 0,
      platformFeePaise: 0,
      discountTotalPaise: 0,
      grandTotalPaise: 0,
      feeSplitMode,
      participants: [],
    };
  }

  const participantSet = new Set(participants.map((p) => p.participantId));
  const itemSubtotals = new Map<string, number>();
  const allocationsByParticipant = new Map<string, ParticipantItemAllocation[]>();

  for (const p of participants) {
    itemSubtotals.set(p.participantId, 0);
    allocationsByParticipant.set(p.participantId, []);
  }

  let subtotalPaise = 0;

  for (const item of items) {
    assertNonNegInt(item.unitPricePaise, `unitPricePaise(${item.name})`);
    assertNonNegInt(item.quantity, `quantity(${item.name})`);
    if (item.quantity === 0) continue;

    const lineTotal = item.unitPricePaise * item.quantity;
    subtotalPaise += lineTotal;

    const validShares = item.isShared
      ? item.shares.filter((s) => participantSet.has(s.participantId) && s.weight > 0)
      : [];

    if (validShares.length > 0) {
      const totalWeight = validShares.reduce((acc, s) => acc + s.weight, 0);
      const distributed = distributeByWeights(
        lineTotal,
        validShares.map((s) => ({ id: s.participantId, weight: s.weight })),
      );
      for (const s of validShares) {
        const sharePaise = distributed.get(s.participantId) ?? 0;
        itemSubtotals.set(
          s.participantId,
          (itemSubtotals.get(s.participantId) ?? 0) + sharePaise,
        );
        const fractionLabel =
          validShares.every((x) => x.weight === validShares[0].weight)
            ? `1/${validShares.length}`
            : `${s.weight}/${totalWeight}`;
        allocationsByParticipant.get(s.participantId)!.push({
          itemId: item.itemId,
          itemName: item.quantity > 1 ? `${item.name} × ${item.quantity}` : item.name,
          isShared: true,
          sharePaise,
          shareFractionLabel: fractionLabel,
        });
      }
    } else {
      const ownerId = participantSet.has(item.addedById)
        ? item.addedById
        : participants[0].participantId;
      itemSubtotals.set(ownerId, (itemSubtotals.get(ownerId) ?? 0) + lineTotal);
      allocationsByParticipant.get(ownerId)!.push({
        itemId: item.itemId,
        itemName: item.quantity > 1 ? `${item.name} × ${item.quantity}` : item.name,
        isShared: false,
        sharePaise: lineTotal,
        shareFractionLabel: '1/1',
      });
    }
  }

  // Clamp discount so total never becomes negative
  const effectiveDiscountPaise = Math.min(charges.discountTotalPaise, subtotalPaise);

  // Proportional weights based on each participant's item subtotal
  const proportionalWeights = participants.map((p) => ({
    id: p.participantId,
    weight: itemSubtotals.get(p.participantId) ?? 0,
  }));

  // Equal weights across all participants
  const equalWeights = participants.map((p) => ({
    id: p.participantId,
    weight: 1,
  }));

  // If subtotal is 0 (e.g. empty cart or ₹0 items), proportional taxes/discounts are 0,
  // and fees fall back to equal distribution if any fees exist so totals still reconcile.
  const effectiveTaxTotal = subtotalPaise === 0 ? 0 : charges.taxTotalPaise;
  const taxMap = distributeByWeights(effectiveTaxTotal, proportionalWeights);
  const discountMap = distributeByWeights(effectiveDiscountPaise, proportionalWeights);

  const feeWeights =
    feeSplitMode === 'EQUAL' || subtotalPaise === 0 ? equalWeights : proportionalWeights;

  const deliveryMap = distributeByWeights(charges.deliveryFeePaise, feeWeights);
  const packagingMap = distributeByWeights(charges.packagingFeePaise, feeWeights);
  const platformMap = distributeByWeights(charges.platformFeePaise, feeWeights);

  const participantBills: ParticipantBillDTO[] = participants.map((p) => {
    const itemsSub = itemSubtotals.get(p.participantId) ?? 0;
    const tax = taxMap.get(p.participantId) ?? 0;
    const delivery = deliveryMap.get(p.participantId) ?? 0;
    const packaging = packagingMap.get(p.participantId) ?? 0;
    const platform = platformMap.get(p.participantId) ?? 0;
    const discount = discountMap.get(p.participantId) ?? 0;

    const total = Math.max(0, itemsSub + tax + delivery + packaging + platform - discount);

    return {
      participantId: p.participantId,
      name: p.name,
      upiId: p.upiId ?? null,
      itemsSubtotalPaise: itemsSub,
      taxPaise: tax,
      deliveryFeePaise: delivery,
      packagingFeePaise: packaging,
      platformFeePaise: platform,
      discountPaise: discount,
      totalPaise: total,
      itemAllocations: allocationsByParticipant.get(p.participantId) ?? [],
    };
  });

  const grandTotalPaise =
    subtotalPaise +
    effectiveTaxTotal +
    charges.deliveryFeePaise +
    charges.packagingFeePaise +
    charges.platformFeePaise -
    effectiveDiscountPaise;

  const sumParticipants = participantBills.reduce((acc, b) => acc + b.totalPaise, 0);
  if (sumParticipants !== grandTotalPaise) {
    throw new Error(
      `Bill reconciliation mismatch: participants sum (${sumParticipants}) !== grandTotal (${grandTotalPaise})`,
    );
  }

  return {
    subtotalPaise,
    taxTotalPaise: effectiveTaxTotal,
    deliveryFeePaise: charges.deliveryFeePaise,
    packagingFeePaise: charges.packagingFeePaise,
    platformFeePaise: charges.platformFeePaise,
    discountTotalPaise: effectiveDiscountPaise,
    grandTotalPaise,
    feeSplitMode,
    participants: participantBills,
  };
}
