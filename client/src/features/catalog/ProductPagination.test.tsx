import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import agent from '../../app/api/agent';
import HomePage from '../home/HomePage';
import Catalog from './Catalog';
import { readCatalogLocation } from './catalogLocation';

jest.mock('./useProductListActions', () => () => ({}));
jest.mock('../../app/api/agent', () => ({
  __esModule: true,
  default: { Catalog: {
    fetchFilters: async () => ({ brands: [], types: [] }),
    list: jest.fn(),
  } },
}));

test.each([6, 12, 24, 48, 7, 0])('reads page size %i', size => {
  expect(readCatalogLocation(new URLSearchParams('pageSize=' + size)).pageSize).toBe(size === 7 || !size ? 12 : size);
});

test.each([HomePage, Catalog])('%p navigates and resets the page when resizing', async Page => {
  const list = jest.mocked(agent.Catalog.list);
  list.mockImplementation(async query => {
    const pageSize = Number(query.get('pageSize'));
    return { items: [], metaData: {
      currentPage: Number(query.get('pageNumber')), pageSize, totalCount: 85, totalPages: Math.ceil(85 / pageSize),
    } };
  });
  render(<MemoryRouter initialEntries={['/?type=Shoes&sort=price']}><Page /></MemoryRouter>);
  const latest = () => list.mock.calls[list.mock.calls.length - 1][0];
  const button = (name: string) => screen.findByRole('button', { name });
  expect(await button('صفحه اول')).toBeDisabled();
  expect(latest().get('pageSize')).toBe('12');
  for (const [name, page] of Object.entries({
    'صفحه بعدی': '2', 'صفحه آخر': '8', 'صفحه قبلی': '7', 'صفحه اول': '1', 'صفحه ۲': '2',
  })) {
    fireEvent.click(await button(name));
    await waitFor(() => expect(latest().get('pageNumber')).toBe(page));
  }
  fireEvent.mouseDown(await screen.findByText('۱۲'));
  fireEvent.click(await screen.findByRole('option', { name: '۲۴' }));
  await waitFor(() => expect(latest().get('pageSize')).toBe('24'));
  expect(latest().get('pageNumber')).toBe('1');
  expect(latest().get('types')).toBe(Page === Catalog ? 'Shoes' : null);
  expect(latest().get('orderBy')).toBe(Page === Catalog ? 'price' : 'name');
});
