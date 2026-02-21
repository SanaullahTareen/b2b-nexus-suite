export interface User {
    id: string;
    name: string;
    email: string;
    profilePicture?: string;
    orderHistory: Order[];
}

export interface Vendor {
    id: string;
    name: string;
    email: string;
    products: Product[];
}

export interface Admin {
    id: string;
    name: string;
    email: string;
    role: 'admin';
}

export interface Order {
    id: string;
    productId: string;
    quantity: number;
    orderDate: Date;
}

export interface Product {
    id: string;
    name: string;
    price: number;
    stock: number;
}