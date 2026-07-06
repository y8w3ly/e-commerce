import {
  deleteOrder,
  getOrderById,
  getOrders,
  getVariantAvailableStock,
  registerInStoreSale,
  resetAdminOrdersMockState,
  updateOrderStatus
} from '@/lib/admin-orders';

describe('admin orders service', () => {
  beforeEach(() => {
    resetAdminOrdersMockState();
  });

  it('restores stock exactly once when an order is cancelled', async () => {
    const variantId = 'robe-soiree-terracotta-terracotta-M';
    const initialStock = getVariantAvailableStock(variantId);

    await updateOrderStatus('ord-1', 'cancelled');
    expect(getVariantAvailableStock(variantId)).toBe(initialStock + 1);

    await updateOrderStatus('ord-1', 'cancelled');
    expect(getVariantAvailableStock(variantId)).toBe(initialStock + 1);
  });

  it('recognizes revenue when an order becomes delivered', async () => {
    const updated = await updateOrderStatus('ord-2', 'delivered');

    expect(updated?.fulfillmentStatus).toBe('delivered');
    expect(updated?.revenueRecognized).toBe(true);
    expect(updated?.stockApplied).toBe(true);
  });

  it('registers an in-store sale with the custom sold price and deducts stock', async () => {
    const variantId = 'maille-lune-moka-moka-S';
    const initialStock = getVariantAvailableStock(variantId);

    await registerInStoreSale({
      productId: 'maille-lune-moka',
      variantId,
      quantity: 1,
      customSoldPrice: 7600,
      paymentMethod: 'cash_in_store',
      note: 'Prix boutique'
    });

    const [latestOrder] = await getOrders();

    expect(latestOrder.source).toBe('in_store');
    expect(latestOrder.paymentStatus).toBe('paid');
    expect(latestOrder.revenueRecognized).toBe(true);
    expect(latestOrder.items[0].finalUnitSoldPrice).toBe(7600);
    expect(getVariantAvailableStock(variantId)).toBe(initialStock - 1);
  });

  it('deleting a stock-applied order safely restores stock and removes the order', async () => {
    const variantId = 'blouse-atelier-sable-sable-S';
    const initialStock = getVariantAvailableStock(variantId);

    await deleteOrder('ord-1');

    expect(getVariantAvailableStock(variantId)).toBe(initialStock + 1);
    await expect(getOrderById('ord-1')).resolves.toBeUndefined();
  });
});
