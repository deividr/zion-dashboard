export interface SalesSummary {
    orders: number;
    deliveries: number;
    pickups: number;
    productSales: number;
}

export interface DailySales {
    date: string;
    orders: number;
    productSales: number;
}

export interface ProductSales {
    productId: string;
    name: string;
    categoryName: string;
    unityType: string;
    quantity: number;
    orders: number;
    sales: number;
}

export interface CategorySales {
    name: string;
    sales: number;
}

export interface CustomerSales {
    customerId: string;
    name: string;
    orders: number;
    sales: number;
}

export interface SalesReport {
    start: string;
    end: string;
    summary: SalesSummary;
    previousSummary: SalesSummary;
    days: DailySales[];
    products: ProductSales[];
    categories: CategorySales[];
    customers?: CustomerSales[];
}
