import { Router } from 'express';
import { getFoodProvider } from '../providers/providerFactory.js';
import { AppError } from '../utils/errors.js';

export const restaurantRouter = Router();

restaurantRouter.get('/', async (req, res, next) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q : undefined;
    const cuisine = typeof req.query.cuisine === 'string' ? req.query.cuisine : undefined;
    const provider = getFoodProvider();
    const result = await provider.searchRestaurants(query, cuisine);
    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

restaurantRouter.get('/:id', async (req, res, next) => {
  try {
    const provider = getFoodProvider();
    const result = await provider.getRestaurant(req.params.id);
    if (!result.restaurant) {
      throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
    }
    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

restaurantRouter.get('/:id/menu', async (req, res, next) => {
  try {
    const provider = getFoodProvider();
    const result = await provider.getMenu(req.params.id);
    if (!result.restaurant) {
      throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
    }
    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});
