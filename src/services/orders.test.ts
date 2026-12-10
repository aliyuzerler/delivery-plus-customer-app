import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiGet, apiPost } from './api';
import { createOrder, fetchMyOrders, fetchOrderQuote } from './orders';

vi.mock('./api', () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}));

describe('order service gateway mappings', () => {
  beforeEach(() => vi.clearAllMocks());

  it('creates an order from the authenticated cart using the retry key', async () => {
    vi.mocked(apiPost).mockResolvedValue({ id: 'order-1' });

    await createOrder('order-key-1');

    expect(apiPost).toHaveBeenCalledWith(
      '/api/orders',
      {},
      true,
      { 'Idempotency-Key': 'order-key-1' },
    );
  });

  it('sends the delivery location with the address and the notes (#54)', async () => {
    vi.mocked(apiPost).mockResolvedValue({ id: 'order-1' });

    await createOrder('order-key-2', { deliveryNotes: ' Ring twice ', delivery: { address: '5 Nile St', latitude: 30.0444, longitude: 31.2357 } });

    expect(apiPost).toHaveBeenCalledWith(
      '/api/orders',
      { deliveryNotes: 'Ring twice', deliveryAddress: '5 Nile St', deliveryLatitude: 30.0444, deliveryLongitude: 31.2357 },
      true,
      { 'Idempotency-Key': 'order-key-2' },
    );
  });

  it('fetches the current customer order list through the authenticated gateway', async () => {
    vi.mocked(apiGet).mockResolvedValue({ items: [] });

    await expect(fetchMyOrders()).resolves.toEqual([]);
    expect(apiGet).toHaveBeenCalledWith('/api/orders', true);
  });

  it('quotes without a point through the authenticated gateway (flat fee)', async () => {
    vi.mocked(apiGet).mockResolvedValue({ subtotalAmount: '100.00', deliveryFee: '25.00', totalAmount: '125.00', currency: 'TRY' });

    await fetchOrderQuote();
    expect(apiGet).toHaveBeenCalledWith('/api/orders/quote', true);
  });

  it('quotes with the delivery point so the backend prices the zone fee (Faz 5.1)', async () => {
    vi.mocked(apiGet).mockResolvedValue({ subtotalAmount: '100.00', deliveryFee: '29.90', totalAmount: '129.90', currency: 'TRY' });

    await fetchOrderQuote({ lat: 41.0082, lng: 28.9784 });
    expect(apiGet).toHaveBeenCalledWith('/api/orders/quote?lat=41.0082&lng=28.9784', true);
  });
});
