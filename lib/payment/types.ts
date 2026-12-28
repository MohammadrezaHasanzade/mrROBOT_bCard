import type { ObjectId } from "mongodb";
import type { ZBoomStoredShipment } from "@/lib/shipping/zboom/types";

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "cancelled"
  | "expired"
  | "payment_review";

export type PaymentStatus =
  | "creating"
  | "pending"
  | "paid"
  | "failed";

export interface OrderItemSnapshot {
  productId: string;
  title: string;
  quantity: number;
  unitPriceRial: number;
  lineTotalRial: number;
  shippingRequired?: boolean;
}

export interface OrderDocument {
  _id: ObjectId;
  userId: ObjectId;
  customer: {
    name: string;
    phone: string;
    email: string | null;
  };
  items: OrderItemSnapshot[];
  amountRial: number;
  currency: "IRR";
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  paidAt?: Date;
  zboomShipment?: ZBoomStoredShipment;
}

export interface PaymentDocument {
  _id: ObjectId;
  orderId: ObjectId;
  userId: ObjectId;
  gateway: string;
  authority?: string;
  factorId?: string;
  referenceId?: string;
  paymentUrl?: string;
  amountRial: number;
  status: PaymentStatus;
  failureCode?: string;
  createdAt: Date;
  updatedAt: Date;
  verifiedAt?: Date;
  // digipay

  trackingCode?: string;
  purchaseType?: number;

  isCredit?: boolean;
  creditProvider?: string;
  repaymentOption?: number;
  rrn?: string;

  deliveryStatus?: "pending" | "delivered" | "failed";
  deliveredAt?: Date;
}
