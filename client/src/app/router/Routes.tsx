import { createBrowserRouter, Navigate, Outlet, useMatch } from "react-router-dom";
import useStorefrontLink from "./useStorefrontLink";
import AboutPage from "../../features/about/AboutPage";
import Login from "../../features/account/Login";
import Register from "../../features/account/Register";
import BasketPage from "../../features/basket/BasketPage";
import Catalog from "../../features/catalog/Catalog";
import ProductDetails from "../../features/catalog/ProductDetails";
import ContactPage from "../../features/contact/ContactPage";
import HomePage from "../../features/home/HomePage";
import NotFound from "../errors/NotFound";
import ServerError from "../errors/ServerError";
import App from "../layout/App";
import RequireAuth from "./RequireAuth";
import Orders from "../../features/orders/Orders";
import CheckoutPage from "../../features/checkout/CheckoutPage";
import PaymentResultPage from "../../features/checkout/PaymentResultPage";
import Inventory from "../../features/admin/Inventory";
import AdminLayout from "../../features/admin/AdminLayout";
import AdminOrders from "../../features/admin/AdminOrders";

function AdminRoute() {
    const orders = !!useMatch('/inventory/orders');
    const onLinkClick = useStorefrontLink();
    return <AdminLayout orders={orders} onLinkClick={onLinkClick}><Outlet /></AdminLayout>;
}

export const router = createBrowserRouter([
    {
        path: '/',
        element: <App />,
        children: [
            {index: true, element: <HomePage />},
            {element: <RequireAuth />, children: [
                {path: 'checkout', element: <CheckoutPage />},
                {path: 'orders', element: <Orders />},
            ]},
            {element: <RequireAuth roles={['Admin']} />, children: [
                {path: 'inventory', element: <AdminRoute />, children: [
                    {index: true, element: <Inventory />},
                    {path: 'orders', element: <AdminOrders />},
                ]},
            ]},
            {path: 'checkout/result', element: <PaymentResultPage />},
            {path: 'catalog', element: <Catalog />},
            {path: 'catalog/:id', element: <ProductDetails />},
            {path: 'about', element: <AboutPage />},
            {path: 'contact', element: <ContactPage />},
            {path: 'server-error', element: <ServerError />},
            {path: 'not-found', element: <NotFound />},
            {path: 'basket', element: <BasketPage />},
            {path: 'login', element: <Login />},
            {path: 'register', element: <Register />},
            {path: '*', element: <Navigate replace to='/not-found' />}
        ]
    }
])
