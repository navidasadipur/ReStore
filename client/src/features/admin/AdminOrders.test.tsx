import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import agent from '../../app/api/agent';
import { AdminOrder } from '../../app/models/order';
import AdminOrders from './AdminOrders';

jest.mock('../../app/api/agent', () => ({ __esModule: true, default: {
  Admin: { orders: jest.fn(), setShipping: jest.fn() },
} }));

const order: AdminOrder = {
  id: 1024, buyerId: 'buyer', orderDate: '2026-12-01T10:00:00Z',
  shippingAddress: { fullName: 'علی محمدی', address1: 'آزادی', address2: '', city: 'تهران', state: '', country: '', zip: '12345' },
  orderItems: [{ productId: 3, name: 'دستکش', price: 500, quantity: 2, pictureUrl: '' }],
  subTotal: 1000, deliveryFee: 100, total: 1100, orderStatus: 'PaymentReceived', shippingStatus: 'Preparing',
};

function page(item: AdminOrder) {
  return { items: [item], metaData: { currentPage: 1, pageSize: 12, totalCount: 1, totalPages: 1 } };
}

test('Persian order number search opens details and refreshes shipping after dispatch', async () => {
  const orders = jest.mocked(agent.Admin.orders).mockResolvedValue(page(order));
  render(<AdminOrders />);
  fireEvent.change(screen.getByLabelText('شماره سفارش یا نام گیرنده'), { target: { value: '۱۰۲۴' } });
  fireEvent.click(screen.getByLabelText('جستجو'));
  await waitFor(() => expect(orders).toHaveBeenLastCalledWith(1, '1024', ''));
  fireEvent.click(await screen.findByRole('button', { name: 'سفارش ۱۰۲۴' }));
  expect(screen.getByText('دستکش')).toBeInTheDocument();
  expect(screen.getByText(/آزادی/)).toBeInTheDocument();
  orders.mockResolvedValue(page({ ...order, shippingStatus: 'Shipped' }));
  fireEvent.click(screen.getByText('ثبت ارسال'));
  expect(agent.Admin.setShipping).toHaveBeenCalledWith(1024, 'Shipped');
  expect(await screen.findByText('ارسال سفارش ثبت شد.')).toBeInTheDocument();
  await screen.findAllByText('ارسال شد');
  expect(screen.queryByText('ثبت ارسال')).not.toBeInTheDocument();
});

test('pending payment has no shipping actions', async () => {
  jest.mocked(agent.Admin.orders).mockResolvedValue(page({ ...order, orderStatus: 'Pending', shippingStatus: 'AwaitingPreparation' }));
  render(<AdminOrders />);
  fireEvent.click(await screen.findByRole('button', { name: 'سفارش ۱۰۲۴' }));
  expect(screen.getByText('دستکش')).toBeInTheDocument();
  expect(screen.queryByText('شروع آماده‌سازی')).not.toBeInTheDocument();
  expect(screen.queryByText('ثبت ارسال')).not.toBeInTheDocument();
});
