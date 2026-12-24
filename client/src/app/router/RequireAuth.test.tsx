import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import RequireAuth from './RequireAuth';

jest.mock('../api/agent', () => ({}));

test.each([
  { roles: null, destination: 'ورود' },
  { roles: ['Member'], destination: 'فروشگاه' },
  { roles: ['Member', 'Admin'], destination: 'مدیریت محصولات' },
])('inventory access for $roles', async ({ roles, destination }) => {
  const user = roles ? { roles } : null;
  const store = configureStore({ reducer: () => ({ account: { user } }) });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/inventory']}>
        <Routes>
          <Route element={<RequireAuth roles={['Admin']} />}>
            <Route path="/inventory" element={<div>مدیریت محصولات</div>} />
          </Route>
          <Route path="/login" element={<div>ورود</div>} />
          <Route path="/catalog" element={<div>فروشگاه</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  expect(await screen.findByText(destination)).toBeInTheDocument();
});
