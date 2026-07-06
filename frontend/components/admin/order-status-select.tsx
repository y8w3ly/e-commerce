'use client';

import { useState } from 'react';
import { updateOrderStatus } from '@/lib/api';
import type { OrderStatus } from '@/lib/types';

const statuses: OrderStatus[] = ['Pending', 'Confirmed', 'Delivered', 'Completed', 'Returned', 'Cancelled'];

export function OrderStatusSelect({ orderId, initialStatus }: { orderId: string; initialStatus: OrderStatus }) {
  const [status, setStatus] = useState(initialStatus);

  return (
    <select
      className="rounded-[16px] border border-charcoal/10 bg-cream px-3 py-2 text-sm"
      value={status}
      onChange={async (event) => {
        const nextStatus = event.target.value as OrderStatus;
        setStatus(nextStatus);
        await updateOrderStatus(orderId, nextStatus);
      }}
    >
      {statuses.map((item) => (
        <option key={item} value={item}>
          {item}
        </option>
      ))}
    </select>
  );
}
