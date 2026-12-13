export type OrderStatus =
  | "pending"
  | "processing"
  | "completed"
  | "cancelled";

export type PaymentMethod = "cod" | "transfer";

export type PaymentStatus = "pending" | "unpaid" | "paid";

export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: string | null;
  image_url: string | null;
  image_public_id: string | null;
  is_active: boolean;
  created_at: string;
};

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  stock: number;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
};

export type Order = {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  note: string | null;
  payment_method: PaymentMethod;
  payment_proof_url: string | null;
  payment_status: PaymentStatus;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
};

export type GuestOrderSummary = {
  order_code: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  total_amount: number;
  created_at: string;
  item_count: number;
};

export type GuestOrderDetail = Omit<
  GuestOrderSummary,
  "item_count"
> & {
  customer_name: string;
  payment_proof_url: string | null;
  items: Pick<OrderItem, "product_name" | "unit_price" | "quantity" | "subtotal">[];
};
