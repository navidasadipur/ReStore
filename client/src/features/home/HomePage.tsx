import agent from '../../app/api/agent';
import { buildCatalogParams } from '../../app/api/catalogParams';
import useStorefrontQuery from '../../app/hooks/useStorefrontQuery';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { catalogHref, readCatalogLocation } from '../catalog/catalogLocation';
import { categoryDisplay } from '../catalog/categoryLabels';
import useProductListActions from '../catalog/useProductListActions';
import HomeView from './HomeView';

const fetchCategories = () => agent.Catalog.fetchFilters(true);

export default function HomePage() {
  const [search, setSearch] = useSearchParams();
  const { pageNumber, pageSize } = readCatalogLocation(search);
  const fetchFeatured = useCallback(() => agent.Catalog.list(buildCatalogParams({
    pageNumber, pageSize, orderBy: 'name', types: [], brands: [],
  }), true), [pageNumber, pageSize]);

  function changePage(page: number, size = pageSize) {
    const next = new URLSearchParams(search);
    next.set('page', String(page));
    next.set('pageSize', String(size));
    setSearch(next, { preventScrollReset: true });
  }
  const categories = useStorefrontQuery(fetchCategories);
  const products = useStorefrontQuery(fetchFeatured);
  const productActions = useProductListActions();
  const types = categories.result.status === 'ready' ? categories.result.data.types : [];
  const tiles = types.map(type => ({ ...categoryDisplay(type), href: catalogHref({ type }) }));
  // Prefer the four categories with dedicated illustrations when the catalog grows.
  tiles.sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));

  return <HomeView categories={tiles.slice(0, 4)} categoryStatus={categories.result.status}
    pagination={{ metaData: products.result.status === 'ready' ? products.result.data.metaData : undefined,
      onPage: changePage, onPageSize: size => changePage(1, size) }}
    products={{ ...productActions, products: products.result.status === 'ready' ? products.result.data.items : [], loading: products.result.status === 'loading' }}
    productsFailed={products.result.status === 'error'} catalogHref={catalogHref()}
    onRetryCategories={categories.retry} onRetryProducts={products.retry} />;
}
