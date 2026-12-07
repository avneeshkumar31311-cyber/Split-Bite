import { env } from '../config/env.js';
import { DemoFoodProvider } from './DemoFoodProvider.js';
import type { FoodProvider } from './FoodProvider.js';
import { SwiggyMcpProvider } from './SwiggyMcpProvider.js';

const demoProvider = new DemoFoodProvider();
const mcpProvider = new SwiggyMcpProvider();

export function getFoodProvider(): FoodProvider {
  if (env.SWIGGY_MODE === 'demo') {
    return demoProvider;
  }

  if (env.SWIGGY_MODE === 'live') {
    return mcpProvider;
  }

  // auto mode: use live MCP only if URL is configured, otherwise fall back to Demo Mode
  if (env.SWIGGY_MCP_URL) {
    return mcpProvider;
  }
  return demoProvider;
}

export function getDemoProvider(): DemoFoodProvider {
  return demoProvider;
}
