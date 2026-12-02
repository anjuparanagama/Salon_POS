import { apiClient } from "../lib/axios";
import { API_ENDPOINTS } from "../config/api.config";

export interface WebOrderItem {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface WebProductOrder {
  id: string;
  order_number: string;
  customer_id?: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  invoice_id?: string | null;
  total_amount: number;
  status: string;
  notes?: string | null;
  items_count: number;
  items: WebOrderItem[];
  created_at: string | null;
}

export interface WebOrderListResponse {
  items: WebProductOrder[];
  total: number;
  page: number;
  page_size: number;
}

export const ordersService = {
  async getOrders(params?: {
    status?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<WebOrderListResponse> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== "all") query.set("status", params.status);
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.page) query.set("page", String(params.page));
    if (params?.page_size) query.set("page_size", String(params.page_size));
    const qs = query.toString();
    const url = qs ? `${API_ENDPOINTS.ORDERS.LIST}?${qs}` : API_ENDPOINTS.ORDERS.LIST;
    const res = await apiClient.get<WebOrderListResponse>(url);
    return res.data;
  },

  async getOrderByRef(orderRef: string): Promise<WebProductOrder> {
    const res = await apiClient.get<WebProductOrder>(API_ENDPOINTS.ORDERS.BY_REF(orderRef));
    return res.data;
  },

  async updateOrderStatus(
    orderId: string,
    status: "Pending" | "Ready" | "Completed" | "Cancelled"
  ): Promise<{ success: boolean; status: string; message: string }> {
    const res = await apiClient.patch<{ success: boolean; status: string; message: string }>(
      API_ENDPOINTS.ORDERS.UPDATE_STATUS(orderId),
      { status }
    );
    return res.data;
  },
};
