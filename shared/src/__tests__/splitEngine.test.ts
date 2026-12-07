import { describe, it, expect } from 'vitest';
import { calculateBillBreakdown, distributeByWeights } from '../splitEngine.js';

describe('distributeByWeights (Hamilton Largest Remainder)', () => {
  it('distributes 100 paise equally across 3 participants deterministically', () => {
    const res = distributeByWeights(100, [
      { id: 'c', weight: 1 },
      { id: 'a', weight: 1 },
      { id: 'b', weight: 1 },
    ]);
    // Tie-breaker is id ascending: 'a' gets the extra 1 paisa
    expect(res.get('a')).toBe(34);
    expect(res.get('b')).toBe(33);
    expect(res.get('c')).toBe(33);
    expect([...res.values()].reduce((s, v) => s + v, 0)).toBe(100);
  });

  it('handles very small fees (1 paisa across 4 participants)', () => {
    const res = distributeByWeights(1, [
      { id: 'u4', weight: 1 },
      { id: 'u2', weight: 1 },
      { id: 'u1', weight: 1 },
      { id: 'u3', weight: 1 },
    ]);
    expect(res.get('u1')).toBe(1);
    expect(res.get('u2')).toBe(0);
    expect(res.get('u3')).toBe(0);
    expect(res.get('u4')).toBe(0);
  });
});

describe('calculateBillBreakdown', () => {
  it('reconciles the 4-participant SplitBite sample order to exact ₹880.00', () => {
    const breakdown = calculateBillBreakdown({
      participants: [
        { participantId: 'avneesh', name: 'Avneesh' },
        { participantId: 'rahul', name: 'Rahul' },
        { participantId: 'priya', name: 'Priya' },
        { participantId: 'aman', name: 'Aman' },
      ],
      items: [
        {
          itemId: 'i1',
          name: 'Paneer Tikka Bowl',
          addedById: 'avneesh',
          unitPricePaise: 22000,
          quantity: 1,
          isShared: false,
          shares: [],
        },
        {
          itemId: 'i2',
          name: 'Chicken Biryani',
          addedById: 'rahul',
          unitPricePaise: 25000,
          quantity: 1,
          isShared: false,
          shares: [],
        },
        {
          itemId: 'i3',
          name: 'Veg Momos',
          addedById: 'priya',
          unitPricePaise: 14000,
          quantity: 1,
          isShared: false,
          shares: [],
        },
        {
          itemId: 'i4',
          name: 'Masala Dosa Combo',
          addedById: 'aman',
          unitPricePaise: 23000,
          quantity: 1,
          isShared: false,
          shares: [],
        },
      ],
      charges: {
        taxTotalPaise: 12000,
        deliveryFeePaise: 0,
        packagingFeePaise: 0,
        platformFeePaise: 0,
        discountTotalPaise: 8000,
      },
      feeSplitMode: 'PROPORTIONAL',
    });

    expect(breakdown.subtotalPaise).toBe(84000);
    expect(breakdown.grandTotalPaise).toBe(88000);

    const byId = Object.fromEntries(breakdown.participants.map((p) => [p.participantId, p]));
    expect(byId.avneesh.totalPaise).toBe(23048);
    expect(byId.rahul.totalPaise).toBe(26190);
    expect(byId.priya.totalPaise).toBe(14667);
    expect(byId.aman.totalPaise).toBe(24095);

    const sum = breakdown.participants.reduce((s, p) => s + p.totalPaise, 0);
    expect(sum).toBe(88000);
  });

  it('handles empty cart and zero subtotal gracefully', () => {
    const breakdown = calculateBillBreakdown({
      participants: [
        { participantId: 'u1', name: 'A' },
        { participantId: 'u2', name: 'B' },
      ],
      items: [],
      charges: {
        taxTotalPaise: 500, // ignored when subtotal is 0
        deliveryFeePaise: 3000,
        packagingFeePaise: 0,
        platformFeePaise: 0,
        discountTotalPaise: 1000, // clamped to 0
      },
      feeSplitMode: 'PROPORTIONAL',
    });

    expect(breakdown.subtotalPaise).toBe(0);
    expect(breakdown.taxTotalPaise).toBe(0);
    expect(breakdown.discountTotalPaise).toBe(0);
    expect(breakdown.grandTotalPaise).toBe(3000);
    expect(breakdown.participants[0].totalPaise).toBe(1500);
    expect(breakdown.participants[1].totalPaise).toBe(1500);
  });

  it('handles single participant', () => {
    const breakdown = calculateBillBreakdown({
      participants: [{ participantId: 'u1', name: 'Solo' }],
      items: [
        {
          itemId: 'i1',
          name: 'Burger',
          addedById: 'u1',
          unitPricePaise: 15900,
          quantity: 2,
          isShared: false,
          shares: [],
        },
      ],
      charges: {
        taxTotalPaise: 1590,
        deliveryFeePaise: 2500,
        packagingFeePaise: 1000,
        platformFeePaise: 500,
        discountTotalPaise: 5000,
      },
      feeSplitMode: 'EQUAL',
    });

    expect(breakdown.grandTotalPaise).toBe(31800 + 1590 + 2500 + 1000 + 500 - 5000);
    expect(breakdown.participants[0].totalPaise).toBe(breakdown.grandTotalPaise);
  });

  it('splits shared items with uneven weights and multiple shared items', () => {
    const breakdown = calculateBillBreakdown({
      participants: [
        { participantId: 'u1', name: 'U1' },
        { participantId: 'u2', name: 'U2' },
        { participantId: 'u3', name: 'U3' },
      ],
      items: [
        {
          itemId: 'pizza',
          name: 'Large Farmhouse Pizza',
          addedById: 'u1',
          unitPricePaise: 50000,
          quantity: 1,
          isShared: true,
          shares: [
            { participantId: 'u1', weight: 2 },
            { participantId: 'u2', weight: 1 },
            { participantId: 'u3', weight: 1 },
          ],
        },
        {
          itemId: 'coke',
          name: 'Coke 750ml',
          addedById: 'u2',
          unitPricePaise: 6000,
          quantity: 1,
          isShared: true,
          shares: [
            { participantId: 'u2', weight: 1 },
            { participantId: 'u3', weight: 1 },
          ],
        },
      ],
      charges: {
        taxTotalPaise: 2800,
        deliveryFeePaise: 3000,
        packagingFeePaise: 1500,
        platformFeePaise: 600,
        discountTotalPaise: 5000,
      },
      feeSplitMode: 'EQUAL',
    });

    const byId = Object.fromEntries(breakdown.participants.map((p) => [p.participantId, p]));
    expect(byId.u1.itemsSubtotalPaise).toBe(25000);
    expect(byId.u2.itemsSubtotalPaise).toBe(12500 + 3000);
    expect(byId.u3.itemsSubtotalPaise).toBe(12500 + 3000);
    // Equal fees: (3000 + 1500 + 600) / 3 = 1700 each
    expect(byId.u1.deliveryFeePaise + byId.u1.packagingFeePaise + byId.u1.platformFeePaise).toBe(1700);

    const sum = breakdown.participants.reduce((s, p) => s + p.totalPaise, 0);
    expect(sum).toBe(breakdown.grandTotalPaise);
  });

  it('clamps discount larger than subtotal so no participant bill is negative', () => {
    const breakdown = calculateBillBreakdown({
      participants: [
        { participantId: 'u1', name: 'U1' },
        { participantId: 'u2', name: 'U2' },
      ],
      items: [
        {
          itemId: 'i1',
          name: 'Chai',
          addedById: 'u1',
          unitPricePaise: 2000,
          quantity: 1,
          isShared: false,
          shares: [],
        },
      ],
      charges: {
        taxTotalPaise: 100,
        deliveryFeePaise: 1000,
        packagingFeePaise: 0,
        platformFeePaise: 0,
        discountTotalPaise: 10000, // exceeds 2000 subtotal
      },
      feeSplitMode: 'EQUAL',
    });

    expect(breakdown.discountTotalPaise).toBe(2000);
    for (const p of breakdown.participants) {
      expect(p.totalPaise).toBeGreaterThanOrEqual(0);
    }
    const sum = breakdown.participants.reduce((s, p) => s + p.totalPaise, 0);
    expect(sum).toBe(breakdown.grandTotalPaise);
  });

  it('handles zero-value items and large quantities without overflow', () => {
    const breakdown = calculateBillBreakdown({
      participants: [
        { participantId: 'u1', name: 'U1' },
        { participantId: 'u2', name: 'U2' },
      ],
      items: [
        {
          itemId: 'free',
          name: 'Extra Sauce',
          addedById: 'u1',
          unitPricePaise: 0,
          quantity: 5,
          isShared: false,
          shares: [],
        },
        {
          itemId: 'bulk',
          name: 'Party Pack',
          addedById: 'u2',
          unitPricePaise: 99900,
          quantity: 50,
          isShared: true,
          shares: [
            { participantId: 'u1', weight: 1 },
            { participantId: 'u2', weight: 2 },
          ],
        },
      ],
      charges: {
        taxTotalPaise: 249750,
        deliveryFeePaise: 0,
        packagingFeePaise: 5000,
        platformFeePaise: 1000,
        discountTotalPaise: 50000,
      },
      feeSplitMode: 'PROPORTIONAL',
    });

    const sum = breakdown.participants.reduce((s, p) => s + p.totalPaise, 0);
    expect(sum).toBe(breakdown.grandTotalPaise);
    expect(breakdown.grandTotalPaise).toBeGreaterThan(0);
  });
});
