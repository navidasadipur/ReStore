import type { ChatReply, ChatToolContext } from '../../features/aiAssistant/catalogTool';
import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { toast } from 'react-toastify';
import { store } from '../store/configureStore';
import { router } from '../router/Routes';
import { Basket as BasketModel } from '../models/basket';
import { AdminOrder, Order, ShippingAddress, ShippingStatus } from '../models/order';
import { Product } from '../models/product';
import { UserSession } from '../models/user';
import { ApiError, Envelope, getErrorMessages, toApiErrorData, unwrapKey, unwrapNothing, unwrapNullable, unwrapOne, unwrapPage } from './contracts';

axios.defaults.baseURL = process.env.REACT_APP_API_URL ?? '/api/';
axios.defaults.withCredentials = true;
const responseBody = <T>(response: AxiosResponse<T>) => response.data;
interface RequestOptions extends AxiosRequestConfig {
    handleErrorInView?: boolean;
}

axios.interceptors.request.use(config => {
    const token = store.getState().account.user?.token;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

axios.interceptors.response.use(response => response, (error: AxiosError<any>) => {
    if ((error.config as RequestOptions | undefined)?.handleErrorInView) {
        const response = error.response;
        const failure = response
            ? toApiErrorData({ data: response.data, status: response.status })
            : { message: 'ارتباط با فروشگاه برقرار نشد.', errors: {} };
        return Promise.reject(new ApiError(failure));
    }
    // BuggyController, authentication and HTTP protocol failures still use status codes.
    if (!error.response) {
        const failure = new ApiError({ message: 'Unable to reach the server. Please try again.', errors: {} });
        toast.error(failure.message);
        return Promise.reject(failure);
    }
    const { status, data } = error.response;
    const failure = new ApiError(toApiErrorData({ data, status }));
    switch (status) {
        case 400:
            if (!data?.errors) toast.error(data?.title ?? failure.message);
            break;
        case 401:
            toast.error(data?.title ?? 'Please sign in to continue.');
            break;
        case 403:
            toast.error('You are not allowed to do that!');
            break;
        case 500:
            router.navigate('/server-error', { state: { error: data } });
            break;
        default:
            break;
    }
    return Promise.reject(failure);
});

async function read<T, R>(request: Promise<Envelope<T>>, unwrap: (envelope: Envelope<T>) => R, notify = true): Promise<R> {
    // Only envelope failures are handled here; HTTP errors were already handled above.
    const envelope = await request;
    try { return unwrap(envelope); }
    catch (error) {
        if (notify) toast.error(getErrorMessages(error).join('\n'));
        throw error;
    }
}

const requests = {
    get: <T>(url: string, params?: URLSearchParams, handleErrorInView = false) => {
        const options: RequestOptions = handleErrorInView ? { params, handleErrorInView } : { params };
        return axios.get<T>(url, options).then(responseBody);
    },
    post: <T>(url: string, body: {}, options?: RequestOptions) => axios.post<T>(url, body, options).then(responseBody),
    put: <T>(url: string, body: {}) => axios.put<T>(url, body).then(responseBody),
    delete: <T>(url: string) => axios.delete<T>(url).then(responseBody),
    postForm: <T>(url: string, data: FormData) => axios.post<T>(url, data).then(responseBody),
    putForm: <T>(url: string, data: FormData) => axios.put<T>(url, data).then(responseBody)
};

export function createFormData(item: Record<string, any>) {
    const formData = new FormData();
    for (const [key, value] of Object.entries(item)) {
        if (value === null || value === undefined) continue;
        if (key === 'file' && !(value instanceof Blob)) continue;
        formData.append(key, value instanceof Blob ? value : String(value));
    }
    return formData;
}

const Catalog = {
    list: (params: URLSearchParams, handleErrorInView = false) => {
        const pageNumber = Math.max(1, Number(params.get('pageNumber')) || 1);
        const requestedSize = Number(params.get('pageSize')) || 6;
        const pageSize = requestedSize > 0 ? Math.min(50, requestedSize) : 6;
        const query = new URLSearchParams(params);
        query.set('pageNumber', String(pageNumber));
        query.set('pageSize', String(pageSize));
        return read(requests.get<Envelope<Product[]>>('products', query, handleErrorInView),
            envelope => unwrapPage(envelope, pageNumber, pageSize), !handleErrorInView);
    },
    details: (id: number): Promise<Product> => read(requests.get<Envelope<Product>>(`products/${id}`), unwrapOne),
    find: (id: number): Promise<Product | null> => read(requests.get<Envelope<Product>>(`products/${id}`, undefined, true), unwrapNullable, false),
    fetchFilters: (handleErrorInView = false): Promise<{ brands: string[], types: string[] }> =>
        read(requests.get<Envelope<{ brands: string[], types: string[] }>>('products/filters', undefined, handleErrorInView), unwrapOne, !handleErrorInView)
};

const Admin = {
    orders: (page: number, search: string, status: ShippingStatus | '') => {
        const params = new URLSearchParams({ 'PagingInfo.PageNumber': String(page), 'PagingInfo.PageRecordCount': '12' });
        if (search) params.set('fullSearchPhrase', search);
        if (status) params.set('shippingStatus', status);
        return read(requests.get<Envelope<AdminOrder[]>>('orders/admin', params, true),
            envelope => unwrapPage(envelope, page, 12), false);
    },
    setShipping: (id: number, status: ShippingStatus) =>
        read(requests.put<Envelope<unknown>>(`orders/${id}/shipping/${status}`, {}), unwrapNothing, false),
    adjustStock: (id: number, delta: number, version: number) =>
        read(requests.post<Envelope<unknown>>(`products/${id}/stock`, { delta, version },
            { handleErrorInView: true }), unwrapNothing, false),
    inventory: (params: URLSearchParams) =>
        read(requests.get<Envelope<Product[]>>('products/inventory', params, true),
            envelope => unwrapPage(envelope, Number(params.get('pageNumber')), Number(params.get('pageSize'))), false),
    setArchived: (id: number, archived: boolean) =>
        read(requests.put<Envelope<unknown>>(`products/${id}/archive`, { archived }), unwrapNothing, false),
    createProduct: async (product: any): Promise<Product> => {
        const id = await read(requests.postForm<Envelope<unknown>>('products', createFormData(product)), unwrapKey, false);
        return Catalog.details(id);
    },
    updateProduct: async (product: any): Promise<Product> => {
        await read(requests.putForm<Envelope<unknown>>('products', createFormData(product)), unwrapNothing, false);
        return Catalog.details(product.id);
    },
    deleteProduct: (id: number) => read(requests.delete<Envelope<unknown>>(`products/${id}`), unwrapNothing)
};

const Basket = {
    get: (): Promise<BasketModel | null> => read(requests.get<Envelope<BasketModel>>('basket'), unwrapNullable),
    addItem: (productId: number, quantity = 1): Promise<BasketModel> =>
        read(requests.post<Envelope<BasketModel>>(`basket?productId=${productId}&quantity=${quantity}`, {}), unwrapOne),
    removeItem: (productId: number, quantity = 1): Promise<BasketModel | null> =>
        read(requests.delete<Envelope<BasketModel>>(`basket?productId=${productId}&quantity=${quantity}`), unwrapNullable)
};

const Account = {
    login: (values: any): Promise<UserSession> => read(requests.post<Envelope<UserSession>>('account/login', values), unwrapOne, false),
    register: (values: any): Promise<number> => read(requests.post<Envelope<unknown>>('account/register', values), unwrapKey, false),
    currentUser: (): Promise<UserSession> => read(requests.get<Envelope<UserSession>>('account/currentUser'), unwrapOne, false),
    fetchAddress: (): Promise<ShippingAddress | null> => read(requests.get<Envelope<ShippingAddress>>('account/savedAddress'), unwrapNullable)
};

interface PendingCheckout {
    checkoutRequestId: string;
    shippingAddress: ShippingAddress;
    saveAddress: boolean;
}

interface ZarinpalPaymentLink {
    orderId: number;
    paymentUrl: string;
}

interface ZarinpalPaymentResult {
    orderId: number;
    paid: boolean;
    referenceId?: number | null;
}

const Orders = {
    list: (pageNumber = 1, pageSize = 25) => {
        const page = Math.max(1, pageNumber);
        const size = pageSize > 0 ? Math.min(200, pageSize) : 25;
        const params = new URLSearchParams({ 'PagingInfo.PageNumber': String(page), 'PagingInfo.PageRecordCount': String(size) });
        return read(requests.get<Envelope<Order[]>>('orders', params), envelope => unwrapPage(envelope, page, size), false);
    },
    fetch: (id: number): Promise<Order> => read(requests.get<Envelope<Order>>(`orders/${id}`), unwrapOne),
    createPending: (checkout: PendingCheckout) => read(requests.post<Envelope<unknown>>('orders/pending', checkout), unwrapKey, false)
};

const Payments = {
    startZarinpal: (orderId: number) =>
        read(requests.post<Envelope<ZarinpalPaymentLink>>('payments/zarinpal/' + orderId, {}), unwrapOne, false),
    verifyZarinpal: (authority: string, status: string) => read(
        requests.get<Envelope<ZarinpalPaymentResult>>('payments/zarinpal/callback', new URLSearchParams({ authority, status })),
        unwrapOne, false)
};

const AiAssistant = {
    chat: (message: string, signal: AbortSignal, context?: ChatToolContext) =>
        requests.post<ChatReply>('aiAssistant/chat', { message, ...context }, { signal, handleErrorInView: true })
};

const TestErrors = {
    get400Error: () => requests.get('buggy/bad-request'),
    get401Error: () => requests.get('buggy/unauthorized'),
    get404Error: () => requests.get('buggy/not-found'),
    get500Error: () => requests.get('buggy/server-error'),
    getValidationError: () => requests.get('buggy/validation-error')
};

const agent = { Catalog, Admin, Basket, Account, Orders, Payments, AiAssistant, TestErrors };
export default agent;
