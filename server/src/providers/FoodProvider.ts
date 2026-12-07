import type {
  MenuItemDTO,
  OrderQuoteDTO,
  ProviderMeta,
  RestaurantDTO,
} from '@splitbite/shared';

export interface QuoteItemInput {
  externalItemId: string;
  quantity: number;
  customizations?: Array<{ groupName: string; optionName: string }>;
}

export interface CheckoutHandoffResult {
  orderReference: string;
  isSimulated: boolean;
  message: string;
  checkoutUrl?: string;
  meta: ProviderMeta;
}

export interface FoodProvider {
  readonly mode: 'demo' | 'live';
  getMeta(): ProviderMeta;
  searchRestaurants(query?: string, cuisine?: string): Promise<{
    restaurants: RestaurantDTO[];
    meta: ProviderMeta;
  }>;
  getRestaurant(restaurantId: string): Promise<{
    restaurant: RestaurantDTO | null;
    meta: ProviderMeta;
  }>;
  getMenu(restaurantId: string): Promise<{
    restaurant: RestaurantDTO | null;
    items: MenuItemDTO[];
    meta: ProviderMeta;
  }>;
  quoteOrder(
    restaurantId: string,
    items: QuoteItemInput[],
    couponCode?: string | null,
  ): Promise<OrderQuoteDTO>;
  placeOrder(params: {
    roomCode: string;
    restaurantId: string;
    grandTotalPaise: number;
    items: QuoteItemInput[];
  }): Promise<CheckoutHandoffResult>;
}
