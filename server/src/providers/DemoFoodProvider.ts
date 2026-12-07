import type {
  MenuItemDTO,
  OrderQuoteDTO,
  ProviderMeta,
  RestaurantDTO,
} from '@splitbite/shared';
import type { CheckoutHandoffResult, FoodProvider, QuoteItemInput } from './FoodProvider.js';

const DEMO_RESTAURANTS: RestaurantDTO[] = [
  {
    id: 'demo-rest-1',
    name: 'Hostel Hub Pizza & Co.',
    cuisines: ['Pizza', 'Italian', 'Fast Food', 'Beverages'],
    rating: 4.4,
    deliveryTimeMinutes: 28,
    costForTwoPaise: 45000,
    isVegOnly: false,
    area: 'North Campus Gate 2',
  },
  {
    id: 'demo-rest-2',
    name: 'Nawab Biryani Express',
    cuisines: ['Biryani', 'North Indian', 'Mughlai'],
    rating: 4.6,
    deliveryTimeMinutes: 35,
    costForTwoPaise: 50000,
    isVegOnly: false,
    area: 'Law Gate Market',
  },
  {
    id: 'demo-rest-3',
    name: 'Kathi Roll & Momos Junction',
    cuisines: ['Rolls', 'Momos', 'Street Food', 'Chinese'],
    rating: 4.3,
    deliveryTimeMinutes: 22,
    costForTwoPaise: 30000,
    isVegOnly: false,
    area: 'Engineering Block Lane',
  },
  {
    id: 'demo-rest-4',
    name: 'Smash & Stack Burgers',
    cuisines: ['Burgers', 'American', 'Beverages', 'Combos'],
    rating: 4.5,
    deliveryTimeMinutes: 25,
    costForTwoPaise: 40000,
    isVegOnly: false,
    area: 'Central Plaza',
  },
  {
    id: 'demo-rest-5',
    name: 'Annapurna Student Thali',
    cuisines: ['North Indian', 'Thali', 'Combos'],
    rating: 4.2,
    deliveryTimeMinutes: 30,
    costForTwoPaise: 32000,
    isVegOnly: true,
    area: 'Hostel Road',
  },
  {
    id: 'demo-rest-6',
    name: 'Chai & Chill Cafe',
    cuisines: ['Beverages', 'Snacks', 'Fast Food'],
    rating: 4.4,
    deliveryTimeMinutes: 18,
    costForTwoPaise: 22000,
    isVegOnly: true,
    area: 'Library Corner',
  },
];

const DEMO_MENUS: Record<string, MenuItemDTO[]> = {
  'demo-rest-1': [
    {
      id: 'item-p1',
      restaurantId: 'demo-rest-1',
      category: 'Shared Pizzas',
      name: 'Farmhouse Extravaganza Pizza',
      description: 'Crisp capsicum, onion, tomato, mushrooms & mozzarella.',
      pricePaise: 34900,
      isVeg: true,
      customizations: [
        {
          groupName: 'Size',
          required: true,
          options: [
            { name: 'Regular (7")', pricePaise: 0 },
            { name: 'Medium (10")', pricePaise: 15000 },
            { name: 'Large (12")', pricePaise: 28000 },
          ],
        },
        {
          groupName: 'Crust',
          required: false,
          options: [
            { name: 'Classic Hand Tossed', pricePaise: 0 },
            { name: 'Cheese Burst', pricePaise: 9900 },
          ],
        },
      ],
    },
    {
      id: 'item-p2',
      restaurantId: 'demo-rest-1',
      category: 'Shared Pizzas',
      name: 'Peri Peri Chicken Pizza',
      description: 'Smoky peri peri chicken, jalapenos, red paprika & cheese.',
      pricePaise: 39900,
      isVeg: false,
      customizations: [
        {
          groupName: 'Size',
          required: true,
          options: [
            { name: 'Regular (7")', pricePaise: 0 },
            { name: 'Medium (10")', pricePaise: 16000 },
            { name: 'Large (12")', pricePaise: 30000 },
          ],
        },
      ],
    },
    {
      id: 'item-p3',
      restaurantId: 'demo-rest-1',
      category: 'Sides & Combos',
      name: 'Cheesy Garlic Breadsticks (6 pcs)',
      description: 'Freshly baked breadsticks brushed with garlic butter & dip.',
      pricePaise: 14900,
      isVeg: true,
    },
    {
      id: 'item-p4',
      restaurantId: 'demo-rest-1',
      category: 'Beverages',
      name: 'Pepsi 750ml Bottle',
      description: 'Chilled 750ml bottle great for sharing.',
      pricePaise: 6000,
      isVeg: true,
    },
  ],
  'demo-rest-2': [
    {
      id: 'item-b1',
      restaurantId: 'demo-rest-2',
      category: 'Hyderabadi Biryani',
      name: 'Hyderabadi Chicken Dum Biryani',
      description: 'Slow-cooked basmati rice with spiced chicken, raita & salan.',
      pricePaise: 25000,
      isVeg: false,
      customizations: [
        {
          groupName: 'Portion',
          required: true,
          options: [
            { name: 'Single Serve', pricePaise: 0 },
            { name: 'Hostel Jumbo (Serves 2)', pricePaise: 19000 },
          ],
        },
      ],
    },
    {
      id: 'item-b2',
      restaurantId: 'demo-rest-2',
      category: 'Hyderabadi Biryani',
      name: 'Paneer Tikka Biryani',
      description: 'Charred paneer cubes layered with saffron basmati rice.',
      pricePaise: 22000,
      isVeg: true,
    },
    {
      id: 'item-b3',
      restaurantId: 'demo-rest-2',
      category: 'Combos',
      name: 'Biryani + Kebab + Thums Up Combo',
      description: 'Single biryani served with 2 seekh kebabs and 250ml Thums Up.',
      pricePaise: 32000,
      isVeg: false,
    },
    {
      id: 'item-b4',
      restaurantId: 'demo-rest-2',
      category: 'Desserts & Drinks',
      name: 'Double Ka Meetha',
      description: 'Classic Hyderabadi bread pudding with dry fruits.',
      pricePaise: 9000,
      isVeg: true,
    },
  ],
  'demo-rest-3': [
    {
      id: 'item-r1',
      restaurantId: 'demo-rest-3',
      category: 'Momos',
      name: 'Steamed Veg Momos (8 pcs)',
      description: 'Served with fiery red chilli garlic chutney.',
      pricePaise: 14000,
      isVeg: true,
      customizations: [
        {
          groupName: 'Style',
          required: true,
          options: [
            { name: 'Steamed', pricePaise: 0 },
            { name: 'Kurkure Fried', pricePaise: 3000 },
            { name: 'Tandoori Masala', pricePaise: 4000 },
          ],
        },
      ],
    },
    {
      id: 'item-r2',
      restaurantId: 'demo-rest-3',
      category: 'Momos',
      name: 'Chicken Tandoori Momos (8 pcs)',
      description: 'Char-grilled chicken momos tossed in creamy tandoori sauce.',
      pricePaise: 18000,
      isVeg: false,
    },
    {
      id: 'item-r3',
      restaurantId: 'demo-rest-3',
      category: 'Kathi Rolls',
      name: 'Double Egg Chicken Kathi Roll',
      description: 'Flaky paratha stuffed with spiced chicken, egg & mint chutney.',
      pricePaise: 16500,
      isVeg: false,
    },
    {
      id: 'item-r4',
      restaurantId: 'demo-rest-3',
      category: 'Kathi Rolls',
      name: 'Paneer Bhurji Roll',
      description: 'Homestyle spiced paneer bhurji wrapped in crisp paratha.',
      pricePaise: 13500,
      isVeg: true,
    },
  ],
  'demo-rest-4': [
    {
      id: 'item-bu1',
      restaurantId: 'demo-rest-4',
      category: 'Burgers',
      name: 'Crispy Aloo Crunch Burger',
      description: 'Golden herb-potato patty with chipotle mayo & lettuce.',
      pricePaise: 11900,
      isVeg: true,
    },
    {
      id: 'item-bu2',
      restaurantId: 'demo-rest-4',
      category: 'Burgers',
      name: 'Double Smash Chicken Burger',
      description: 'Two juicy smashed chicken patties, cheddar & house sauce.',
      pricePaise: 21900,
      isVeg: false,
      customizations: [
        {
          groupName: 'Add-ons',
          required: false,
          options: [
            { name: 'Extra Cheese Slice', pricePaise: 2500 },
            { name: 'Jalapenos & Pickles', pricePaise: 1500 },
          ],
        },
      ],
    },
    {
      id: 'item-bu3',
      restaurantId: 'demo-rest-4',
      category: 'Combos',
      name: 'Hostel Squad Fries Bucket',
      description: 'Jumbo peri peri fries bucket with 3 dips (great for 3-4 people).',
      pricePaise: 24000,
      isVeg: true,
    },
    {
      id: 'item-bu4',
      restaurantId: 'demo-rest-4',
      category: 'Beverages',
      name: 'Classic Cold Coffee',
      description: 'Thick blended iced coffee.',
      pricePaise: 11000,
      isVeg: true,
    },
  ],
  'demo-rest-5': [
    {
      id: 'item-t1',
      restaurantId: 'demo-rest-5',
      category: 'Thalis & Meals',
      name: 'Student Special Veg Thali',
      description: 'Dal Makhani, Paneer Butter Masala, 3 Butter Roti, Rice, Salad & Gulab Jamun.',
      pricePaise: 21000,
      isVeg: true,
    },
    {
      id: 'item-t2',
      restaurantId: 'demo-rest-5',
      category: 'Thalis & Meals',
      name: 'Rajma Chawal Comfort Bowl',
      description: 'Homestyle Punjabi rajma served over steamed jeera rice.',
      pricePaise: 14500,
      isVeg: true,
    },
    {
      id: 'item-t3',
      restaurantId: 'demo-rest-5',
      category: 'Combos',
      name: 'Chole Bhature (2 pcs) + Lassi',
      description: 'Fluffy bhature with Amritsari chole and sweet lassi.',
      pricePaise: 17500,
      isVeg: true,
    },
  ],
  'demo-rest-6': [
    {
      id: 'item-c1',
      restaurantId: 'demo-rest-6',
      category: 'Beverages',
      name: 'Masala Chai Flask (Serves 4)',
      description: 'Hot ginger-cardamom chai in a disposable insulated flask.',
      pricePaise: 16000,
      isVeg: true,
    },
    {
      id: 'item-c2',
      restaurantId: 'demo-rest-6',
      category: 'Snacks',
      name: 'Bun Maska & Maggi Combo',
      description: 'Toasted sweet bun with butter + classic cheese masala Maggi.',
      pricePaise: 12000,
      isVeg: true,
    },
    {
      id: 'item-c3',
      restaurantId: 'demo-rest-6',
      category: 'Snacks',
      name: 'Peri Peri Cheese Sandwich',
      description: '3-layer grilled sandwich with melted mozzarella.',
      pricePaise: 13000,
      isVeg: true,
    },
  ],
};

export class DemoFoodProvider implements FoodProvider {
  readonly mode = 'demo' as const;

  getMeta(): ProviderMeta {
    return {
      mode: 'demo',
      sourceLabel: 'Demo Mode (Simulated Swiggy Catalog)',
    };
  }

  async searchRestaurants(query?: string, cuisine?: string) {
    let list = [...DEMO_RESTAURANTS];
    if (query && query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
          r.area.toLowerCase().includes(q),
      );
    }
    if (cuisine && cuisine.trim() && cuisine !== 'All') {
      const c = cuisine.trim().toLowerCase();
      list = list.filter((r) => r.cuisines.some((rc) => rc.toLowerCase() === c));
    }
    return { restaurants: list, meta: this.getMeta() };
  }

  async getRestaurant(restaurantId: string) {
    const restaurant = DEMO_RESTAURANTS.find((r) => r.id === restaurantId) ?? null;
    return { restaurant, meta: this.getMeta() };
  }

  async getMenu(restaurantId: string) {
    const restaurant = DEMO_RESTAURANTS.find((r) => r.id === restaurantId) ?? null;
    const items = DEMO_MENUS[restaurantId] ?? [];
    return { restaurant, items, meta: this.getMeta() };
  }

  resolveItemPricePaise(
    restaurantId: string,
    externalItemId: string,
    customizations: Array<{ groupName: string; optionName: string }> = [],
  ): {
    item: MenuItemDTO;
    unitPricePaise: number;
    resolvedCustomizations: Array<{ groupName: string; optionName: string; pricePaise: number }>;
  } | null {
    const menu = DEMO_MENUS[restaurantId] ?? [];
    const item = menu.find((m) => m.id === externalItemId);
    if (!item) return null;

    let extraPaise = 0;
    const resolvedCustomizations: Array<{
      groupName: string;
      optionName: string;
      pricePaise: number;
    }> = [];

    for (const sel of customizations) {
      const group = item.customizations?.find((g) => g.groupName === sel.groupName);
      const opt = group?.options.find((o) => o.name === sel.optionName);
      if (opt) {
        extraPaise += opt.pricePaise;
        resolvedCustomizations.push({
          groupName: sel.groupName,
          optionName: sel.optionName,
          pricePaise: opt.pricePaise,
        });
      }
    }

    return {
      item,
      unitPricePaise: item.pricePaise + extraPaise,
      resolvedCustomizations,
    };
  }

  async quoteOrder(
    restaurantId: string,
    items: QuoteItemInput[],
    couponCode?: string | null,
  ): Promise<OrderQuoteDTO> {
    let itemsSubtotalPaise = 0;
    for (const line of items) {
      const resolved = this.resolveItemPricePaise(
        restaurantId,
        line.externalItemId,
        line.customizations,
      );
      if (resolved) {
        itemsSubtotalPaise += resolved.unitPricePaise * line.quantity;
      }
    }

    // Realistic Indian restaurant charges (in paise)
    const taxTotalPaise = Math.round(itemsSubtotalPaise * 0.05); // 5% GST
    const deliveryFeePaise = itemsSubtotalPaise > 0 ? 3500 : 0; // ₹35
    const packagingFeePaise = itemsSubtotalPaise > 0 ? 2000 : 0; // ₹20
    const platformFeePaise = itemsSubtotalPaise > 0 ? 600 : 0; // ₹6

    let discountTotalPaise = 0;
    let appliedCouponCode: string | null = null;
    const code = couponCode?.trim().toUpperCase();

    if (code === 'CAMPUS80' && itemsSubtotalPaise >= 50000) {
      discountTotalPaise = 8000;
      appliedCouponCode = 'CAMPUS80';
    } else if (code === 'HOSTEL50' && itemsSubtotalPaise >= 30000) {
      discountTotalPaise = 5000;
      appliedCouponCode = 'HOSTEL50';
    } else if (code === 'SPLIT10' && itemsSubtotalPaise > 0) {
      discountTotalPaise = Math.min(10000, Math.round(itemsSubtotalPaise * 0.1));
      appliedCouponCode = 'SPLIT10';
    }

    discountTotalPaise = Math.min(discountTotalPaise, itemsSubtotalPaise);

    const grandTotalPaise =
      itemsSubtotalPaise +
      taxTotalPaise +
      deliveryFeePaise +
      packagingFeePaise +
      platformFeePaise -
      discountTotalPaise;

    return {
      restaurantId,
      itemsSubtotalPaise,
      taxTotalPaise,
      deliveryFeePaise,
      packagingFeePaise,
      platformFeePaise,
      discountTotalPaise,
      grandTotalPaise,
      appliedCouponCode,
      meta: this.getMeta(),
    };
  }

  async placeOrder(params: {
    roomCode: string;
    restaurantId: string;
    grandTotalPaise: number;
    items: QuoteItemInput[];
  }): Promise<CheckoutHandoffResult> {
    return {
      orderReference: `DEMO-${params.roomCode}-${Date.now().toString(36).toUpperCase()}`,
      isSimulated: true,
      message:
        'Simulated checkout completed in Demo Mode. No real Swiggy order or payment was placed.',
      meta: this.getMeta(),
    };
  }
}
