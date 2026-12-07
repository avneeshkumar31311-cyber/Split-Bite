import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type {
  MenuItemDTO,
  OrderQuoteDTO,
  ProviderMeta,
  RestaurantDTO,
} from '@splitbite/shared';
import type { CheckoutHandoffResult, FoodProvider, QuoteItemInput } from './FoodProvider.js';
import { env } from '../config/env.js';

/**
 * Modular Swiggy Food MCP adapter.
 * Connects to an external MCP server when SWIGGY_MCP_URL is configured.
 * Does not invent undocumented tools: inspects available tools via listTools().
 */
export class SwiggyMcpProvider implements FoodProvider {
  readonly mode = 'live' as const;
  private client: Client | null = null;
  private discoveredTools: Set<string> = new Set();

  getMeta(): ProviderMeta {
    return {
      mode: 'live',
      sourceLabel: 'Swiggy Food MCP (Live)',
    };
  }

  async ensureConnected(): Promise<Client> {
    if (!env.SWIGGY_MCP_URL) {
      throw new Error('SWIGGY_MCP_URL is not configured for live Swiggy MCP mode.');
    }
    if (this.client) return this.client;

    const headers: Record<string, string> = {};
    if (env.SWIGGY_MCP_TOKEN) {
      headers.Authorization = `Bearer ${env.SWIGGY_MCP_TOKEN}`;
    }

    const transport = new StreamableHTTPClientTransport(new URL(env.SWIGGY_MCP_URL), {
      requestInit: { headers },
    });

    const client = new Client({ name: 'splitbite-server', version: '1.0.0' });
    await client.connect(transport);
    const toolsList = await client.listTools();
    this.discoveredTools = new Set(toolsList.tools.map((t) => t.name));
    this.client = client;
    return client;
  }

  private async callToolIfAvailable<T>(toolName: string, args: Record<string, unknown>): Promise<T> {
    const client = await this.ensureConnected();
    if (!this.discoveredTools.has(toolName)) {
      throw new Error(
        `Configured Swiggy MCP server does not expose tool "${toolName}". Available tools: ${[...this.discoveredTools].join(', ') || 'none'}`,
      );
    }
    const res = await client.callTool({ name: toolName, arguments: args });
    const textContent = (res.content as Array<{ type: string; text?: string }>)?.find(
      (c) => c.type === 'text' && c.text,
    );
    if (!textContent?.text) {
      throw new Error(`Empty response from MCP tool "${toolName}"`);
    }
    return JSON.parse(textContent.text) as T;
  }

  async searchRestaurants(query?: string, cuisine?: string): Promise<{
    restaurants: RestaurantDTO[];
    meta: ProviderMeta;
  }> {
    const data = await this.callToolIfAvailable<{ restaurants?: RestaurantDTO[] }>(
      'search_restaurants',
      { query: query ?? '', cuisine: cuisine ?? '' },
    );
    return { restaurants: data.restaurants ?? [], meta: this.getMeta() };
  }

  async getRestaurant(restaurantId: string): Promise<{
    restaurant: RestaurantDTO | null;
    meta: ProviderMeta;
  }> {
    const data = await this.callToolIfAvailable<{ restaurant?: RestaurantDTO | null }>(
      'get_restaurant',
      { restaurantId },
    );
    return { restaurant: data.restaurant ?? null, meta: this.getMeta() };
  }

  async getMenu(restaurantId: string): Promise<{
    restaurant: RestaurantDTO | null;
    items: MenuItemDTO[];
    meta: ProviderMeta;
  }> {
    const data = await this.callToolIfAvailable<{
      restaurant?: RestaurantDTO | null;
      items?: MenuItemDTO[];
    }>('get_menu', { restaurantId });
    return {
      restaurant: data.restaurant ?? null,
      items: data.items ?? [],
      meta: this.getMeta(),
    };
  }

  async quoteOrder(
    restaurantId: string,
    items: QuoteItemInput[],
    couponCode?: string | null,
  ): Promise<OrderQuoteDTO> {
    const data = await this.callToolIfAvailable<OrderQuoteDTO>('quote_order', {
      restaurantId,
      items,
      couponCode: couponCode ?? undefined,
    });
    return { ...data, meta: this.getMeta() };
  }

  async placeOrder(params: {
    roomCode: string;
    restaurantId: string;
    grandTotalPaise: number;
    items: QuoteItemInput[];
  }): Promise<CheckoutHandoffResult> {
    // Only invoke checkout handoff if the connected MCP server explicitly exposes it
    if (this.discoveredTools.has('create_checkout_handoff')) {
      const data = await this.callToolIfAvailable<{
        orderReference: string;
        checkoutUrl?: string;
        message?: string;
      }>('create_checkout_handoff', params);
      return {
        orderReference: data.orderReference,
        isSimulated: false,
        checkoutUrl: data.checkoutUrl,
        message: data.message ?? 'Checkout handoff created via Swiggy Food MCP.',
        meta: this.getMeta(),
      };
    }

    return {
      orderReference: `MCP-HANDOFF-${params.roomCode}`,
      isSimulated: false,
      message:
        'Connected Swiggy MCP server does not expose automated checkout. Complete payment on Swiggy and track settlements in SplitBite.',
      meta: this.getMeta(),
    };
  }
}
