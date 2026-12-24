export type ShippingStatus = 'AwaitingPreparation' | 'Preparing' | 'Shipped';
export interface AdminOrder extends Order {
    shippingStatus: ShippingStatus;
}

export interface Order {
    id: number;
    buyerId: string;
    shippingAddress: ShippingAddress;
    orderDate: string;
    orderItems: OrderItem[];
    subTotal: number;
    deliveryFee: number;
    orderStatus: string;
    total: number;
  }
  
  export interface OrderItem {
    productId: number;
    name: string;
    pictureUrl: string;
    price: number;
    quantity: number;
  }
  
  export interface ShippingAddress {
    fullName: string;
    address1: string;
    address2: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  }
