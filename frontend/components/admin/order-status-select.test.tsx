import { fireEvent, render, screen } from '@testing-library/react';
import { OrderStatusSelect } from '@/components/admin/order-status-select';

const updateOrderStatus = vi.fn();

vi.mock('@/lib/api', () => ({
  updateOrderStatus: (...args: unknown[]) => updateOrderStatus(...args)
}));

describe('OrderStatusSelect', () => {
  it('sends status updates to the service layer', async () => {
    render(<OrderStatusSelect orderId="ord-1" initialStatus="Pending" />);

    fireEvent.change(screen.getByDisplayValue('Pending'), { target: { value: 'Completed' } });

    expect(updateOrderStatus).toHaveBeenCalledWith('ord-1', 'Completed');
  });
});
