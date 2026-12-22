import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Inventory from './Inventory';
import agent from '../../app/api/agent';

jest.mock('../../app/api/agent', () => ({ __esModule: true, default: {
  Catalog: { details: jest.fn(), fetchFilters: jest.fn() },
  Admin: { inventory: jest.fn(), setArchived: jest.fn(), adjustStock: jest.fn(), updateProduct: jest.fn(), createProduct: jest.fn() },
} }));

const product = { id: 7, name: 'کفش', price: 300, brand: 'Brand', type: 'Shoes', quantityInStock: 10, stockVersion: 4, pictureUrl: '/shoe.png' };

beforeEach(() => {
  jest.mocked(agent.Catalog.fetchFilters).mockResolvedValue({ brands: ['Brand'], types: ['Shoes'] });
  jest.mocked(agent.Admin.inventory).mockResolvedValue({
    items: [product], metaData: { currentPage: 1, totalPages: 1, totalCount: 1, pageSize: 12 },
  });
});

test('stock dialog previews both directions and blocks a negative balance', async () => {
  render(<Inventory />);
  fireEvent.click(await screen.findByText('تغییر موجودی'));
  const dialog = within(screen.getByRole('dialog'));
  const amount = dialog.getByLabelText('مقدار تغییر');
  fireEvent.change(amount, { target: { value: '۳' } });
  expect(dialog.getByText('موجودی جدید: ۱۳ عدد')).toBeInTheDocument();
  fireEvent.click(dialog.getByText('کاهش'));
  fireEvent.change(amount, { target: { value: '11' } });
  expect(dialog.getByText('ثبت تغییرات')).toBeDisabled();
  fireEvent.change(amount, { target: { value: '3' } });
  expect(dialog.getByText('موجودی جدید: ۷ عدد')).toBeInTheDocument();
  fireEvent.click(dialog.getByText('ثبت تغییرات'));
  expect(agent.Admin.adjustStock).toHaveBeenCalledWith(7, -3, 4);
  expect(await screen.findByText('موجودی محصول به‌روز شد.')).toBeInTheDocument();
  expect(agent.Admin.inventory).toHaveBeenCalledTimes(2);
});

test('edit loads details and saves the price without overwriting stock', async () => {
  jest.mocked(agent.Catalog.details).mockResolvedValue({ ...product, description: 'توضیح کامل' });
  render(<Inventory />);
  fireEvent.click(await screen.findByLabelText('ویرایش کفش'));
  expect(await screen.findByDisplayValue('توضیح کامل')).toBeInTheDocument();
  expect(agent.Catalog.details).toHaveBeenCalledWith(7);
  fireEvent.change(screen.getByLabelText('قیمت (ریال)'), { target: { value: '800' } });
  fireEvent.click(screen.getByText('ذخیره محصول'));
  expect(await screen.findByText('تغییرات محصول ذخیره شد.')).toBeInTheDocument();
  const data = jest.mocked(agent.Admin.updateProduct).mock.calls[0][0];
  expect(data).toMatchObject({ id: 7, price: 800, description: 'توضیح کامل' });
  expect(data).not.toHaveProperty('quantityInStock');
});

test('creation requires an image and sends initial stock', async () => {
  URL.createObjectURL = jest.fn(() => 'blob:preview');
  URL.revokeObjectURL = jest.fn();
  render(<Inventory />);
  fireEvent.click(await screen.findByText('افزودن محصول'));
  for (const [label, value] of Object.entries({
    'نام محصول': 'کفش', 'برند': 'Brand', 'دسته‌بندی': 'Shoes', 'قیمت (ریال)': '300',
    'توضیحات': 'توضیح', 'موجودی اولیه': '8',
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByText('ذخیره محصول'));
  expect(await screen.findByText('تصویر محصول را انتخاب کنید.')).toBeInTheDocument();
  const file = new File(['image'], 'shoe.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('انتخاب تصویر'), { target: { files: [file] } });
  fireEvent.click(screen.getByText('ذخیره محصول'));
  await waitFor(() => expect(agent.Admin.createProduct).toHaveBeenCalledWith(expect.objectContaining({ file, quantityInStock: 8 })));
});

test('search and archive require explicit submission and confirmation', async () => {
  render(<Inventory />);
  fireEvent.change(screen.getByPlaceholderText('جستجوی محصول'), { target: { value: 'کفش' } });
  fireEvent.click(screen.getByLabelText('جستجو'));
  await screen.findByLabelText('بایگانی کفش');
  const calls = jest.mocked(agent.Admin.inventory).mock.calls;
  expect(calls[calls.length - 1][0].get('fullSearchPhrase')).toBe('کفش');
  fireEvent.click(screen.getByLabelText('بایگانی کفش'));
  expect(agent.Admin.setArchived).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'بایگانی' }));
  expect(agent.Admin.setArchived).toHaveBeenCalledWith(7, true);
  expect(await screen.findByText('محصول بایگانی شد.')).toBeInTheDocument();
});
