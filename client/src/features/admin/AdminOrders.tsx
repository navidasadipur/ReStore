import { useCallback, useEffect, useState } from 'react';
import agent from '../../app/api/agent';
import useStorefrontQuery from '../../app/hooks/useStorefrontQuery';
import { ShippingStatus } from '../../app/models/order';
import AdminOrdersView from './AdminOrdersView';

export interface OrderFilters {
  page: number;
  search: string;
  status: ShippingStatus | '';
}

export default function AdminOrders() {
  const [filters, setFilters] = useState<OrderFilters>({ page: 1, search: '', status: '' });
  const [selected, setSelected] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() => agent.Admin.orders(filters.page, filters.search, filters.status), [filters]);
  const { result, retry } = useStorefrontQuery(load);
  const page = result.status === 'ready' ? result.data : undefined;

  useEffect(() => {
    if (page && page.metaData.totalPages < filters.page)
      setFilters(current => ({ ...current, page: page.metaData.totalPages }));
  }, [page, filters.page]);

  async function update(id: number, target: ShippingStatus) {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await agent.Admin.setShipping(id, target);
      setNotice(target === 'Shipped' ? 'ارسال سفارش ثبت شد.' : 'آماده‌سازی سفارش آغاز شد.');
    } catch {
      setError('تغییر وضعیت تأیید نشد. وضعیت فعلی سفارش را بررسی کنید.');
    } finally {
      retry();
      setBusy(false);
    }
  }

  return <AdminOrdersView filters={filters} page={page} failed={result.status === 'error'} onRetry={retry}
    selected={page?.items.find(order => order.id === selected)} onSelect={setSelected}
    busy={busy} notice={notice} error={error} onUpdate={update}
    onFilter={changes => {
      setSelected(undefined);
      setNotice('');
      setError('');
      setFilters(current => ({ ...current, page: 1, ...changes }));
    }} />;
}
