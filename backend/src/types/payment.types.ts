import { z } from "zod";

export const initializePaymentSchema = z.object({
  orderId: z.string().uuid(),
});

export const verifyPaymentSchema = z.object({
  reference: z.string().trim().min(8).max(100),
});

export type InitializePaymentInput = z.infer<
  typeof initializePaymentSchema
>;

export type VerifyPaymentInput = z.infer<
  typeof verifyPaymentSchema
>;

export interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    reference: string;
    status: string;
    amount: number;
    currency: string;
    metadata?: {
      order_id?: string;
    } | null;
  };
}

export interface PaymentInitializationResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
  amount: number;
  currency: string;
}

export interface PaymentVerificationResult {
  reference: string;
  status: "paid";
  orderId: string;
  amount: number;
  currency: string;
}