import { useCallback, useEffect, useState } from 'react';
import { Alert, Box } from '@mui/material';
import agent from '../../app/api/agent';
import { buildCatalogParams } from '../../app/api/catalogParams';
import useStorefrontQuery from '../../app/hooks/useStorefrontQuery';
import { Product } from '../../app/models/product';
import InventoryView from './InventoryView';
import ProductForm, { ProductInput } from './ProductForm';

export default function Inventory() {
  const [filters, setFilters] = useState({ search: '', type: '', status: 'active', page: 1, size: 12 });
  const [editing, setEditing] = useState<Product | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    const params = buildCatalogParams({
      pageNumber: filters.page, pageSize: filters.size, orderBy: 'name',
      searchTerm: filters.search, types: filters.type ? [filters.type] : [], brands: [],
    });
    params.set('archived', String(filters.status === 'archived'));
    params.set('outOfStock', String(filters.status === 'empty'));
    return agent.Admin.inventory(params);
  }, [filters]);
  const inventory = useStorefrontQuery(load);
  const categories = useStorefrontQuery(useCallback(() => agent.Catalog.fetchFilters(true), []));
  const page = inventory.result.status === 'ready' ? inventory.result.data : undefined;
  const options = categories.result.status === 'ready' ? categories.result.data : undefined;

  useEffect(() => {
    if (page && filters.page > page.metaData.totalPages)
      setFilters(current => ({ ...current, page: page.metaData.totalPages }));
  }, [page, filters.page]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch {
      setError('عملیات انجام نشد. دوباره تلاش کنید.');
    } finally {
      setBusy(false);
    }
  }

  async function save(data: ProductInput) {
    if (editing) await agent.Admin.updateProduct({ ...data, id: editing.id });
    else await agent.Admin.createProduct(data);
    setEditing(undefined);
    setNotice(editing ? 'تغییرات محصول ذخیره شد.' : 'محصول اضافه شد.');
    inventory.retry();
    categories.retry();
  }

  return <InventoryView filters={filters} types={options?.types ?? []} page={page}
    busy={busy} error={error} notice={notice}
    failed={inventory.result.status === 'error'} onRetry={inventory.retry}
    onFilter={changes => {
      setFilters(current => ({ ...current, page: 1, ...changes }));
      setNotice('');
      setError('');
    }}
    onCreate={() => setEditing(null)}
    onEdit={id => run(async () => setEditing(await agent.Catalog.details(id)))}
    onStock={(id, delta, version) => run(async () => {
      try {
        await agent.Admin.adjustStock(id, delta, version);
        setNotice('موجودی محصول به‌روز شد.');
      } catch {
        setError('ثبت تغییر تأیید نشد. موجودی را دوباره بررسی کنید. تعداد سفارش‌های در حال پرداخت تا ۳۰ دقیقه از کاهش دستی محفوظ است.');
      } finally {
        inventory.retry();
      }
    })}
    onArchive={id => run(async () => {
      const archive = filters.status !== 'archived';
      await agent.Admin.setArchived(id, archive);
      setNotice(archive ? 'محصول بایگانی شد.' : 'محصول دوباره فعال شد.');
      inventory.retry();
      categories.retry();
    })}>
    {editing !== undefined && <Box>
      {categories.result.status === 'error' && <Alert severity="warning">پیشنهادهای دسته و برند در دسترس نیستند.</Alert>}
      <ProductForm product={editing ?? undefined} brands={options?.brands ?? []} types={options?.types ?? []}
        onSave={save} cancelEdit={() => setEditing(undefined)} />
    </Box>}
  </InventoryView>;
}
