import { randomUUID } from "crypto";
import sql from "../config/db";
import {
    InitializePaymentInput,
    PaymentInitializationResult,
    PaymentVerificationResult,
    PaystackInitializeResponse,
    PaystackVerifyResponse,
    VerifyPaymentInput,
} from "../types/payment.types";

const PAYSTACK_BASE_URL = "https://api.paystack.co";
const PAYMENT_CURRENCY = "ZAR";

function getPaystackSecret(): string {
  const secret = process.env.PAYSTACK_SECRET_KEY;

  if (!secret) {
    throw new Error("PAYSTACK_SECRET_KEY is missing from backend .env");
  }

  return secret;
}

async function paystackRequest<T>(
  endpoint: string,
  method: "GET" | "POST",
  body?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(`${PAYSTACK_BASE_URL}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${getPaystackSecret()}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const result = (await response.json()) as T & {
    status?: boolean;
    message?: string;
  };

  if (!response.ok || result.status === false) {
    throw new Error(result.message || "Paystack request failed");
  }

  return result;
}

export async function initializeOrderPayment(
  userId: string,
  input: InitializePaymentInput
): Promise<PaymentInitializationResult> {
  const orders = await sql`
    SELECT
      o.id,
      o.user_id,
      o.payment_method,
      o.payment_status,
      o.status,
      o.total,
      u.email
    FROM orders o
    INNER JOIN users u ON u.id = o.user_id
    WHERE o.id = ${input.orderId}
      AND o.user_id = ${userId}
    LIMIT 1
  `;

  if (orders.length === 0) {
    throw new Error("Order not found");
  }

  const order = orders[0];

  if (order.payment_method !== "eft") {
    throw new Error("This order is not configured for online payment");
  }

  if (order.payment_status === "paid") {
    throw new Error("This order has already been paid");
  }

  if (order.status === "cancelled") {
    throw new Error("Cancelled orders cannot be paid");
  }

  const amountInCents = Math.round(Number(order.total) * 100);

  if (!Number.isFinite(amountInCents) || amountInCents <= 0) {
    throw new Error("Order total is invalid");
  }

  const existingPayments = await sql`
    SELECT reference, authorization_url, access_code, amount, currency
    FROM payment_transactions
    WHERE order_id = ${order.id}
      AND user_id = ${userId}
      AND status = 'pending'
      AND authorization_url IS NOT NULL
    ORDER BY created_at DESC
    LIMIT 1
  `;

  if (existingPayments.length > 0) {
    const existing = existingPayments[0];

    return {
      authorizationUrl: existing.authorization_url,
      accessCode: existing.access_code,
      reference: existing.reference,
      amount: Number(existing.amount),
      currency: existing.currency,
    };
  }

  const reference = `LE-${randomUUID()}`;

  await sql`
    INSERT INTO payment_transactions (
      order_id,
      user_id,
      provider,
      reference,
      amount,
      currency,
      status
    )
    VALUES (
      ${order.id},
      ${userId},
      'paystack',
      ${reference},
      ${amountInCents},
      ${PAYMENT_CURRENCY},
      'pending'
    )
  `;

  try {
    const callbackUrl = process.env.PAYSTACK_CALLBACK_URL;

    const payload: Record<string, unknown> = {
      email: order.email,
      amount: amountInCents,
      currency: PAYMENT_CURRENCY,
      reference,
      metadata: {
        order_id: order.id,
        user_id: userId,
        application: "LekkerEats",
      },
    };

    if (callbackUrl) {
      payload.callback_url = callbackUrl;
    }

    const paystackResponse =
      await paystackRequest<PaystackInitializeResponse>(
        "/transaction/initialize",
        "POST",
        payload
      );

    const paymentData = paystackResponse.data;

    await sql`
      UPDATE payment_transactions
      SET authorization_url = ${paymentData.authorization_url},
          access_code = ${paymentData.access_code},
          updated_at = NOW()
      WHERE reference = ${reference}
    `;

    return {
      authorizationUrl: paymentData.authorization_url,
      accessCode: paymentData.access_code,
      reference: paymentData.reference,
      amount: amountInCents,
      currency: PAYMENT_CURRENCY,
    };
  } catch (error) {
    await sql`
      UPDATE payment_transactions
      SET status = 'failed',
          updated_at = NOW()
      WHERE reference = ${reference}
    `;

    throw error;
  }
}

export async function verifyOrderPayment(
  userId: string,
  input: VerifyPaymentInput
): Promise<PaymentVerificationResult> {
  const payments = await sql`
    SELECT
      pt.id,
      pt.order_id,
      pt.user_id,
      pt.reference,
      pt.amount,
      pt.currency,
      pt.status,
      o.payment_status
    FROM payment_transactions pt
    INNER JOIN orders o ON o.id = pt.order_id
    WHERE pt.reference = ${input.reference}
      AND pt.user_id = ${userId}
    LIMIT 1
  `;

  if (payments.length === 0) {
    throw new Error("Payment reference not found");
  }

  const payment = payments[0];

  if (payment.status === "paid" || payment.payment_status === "paid") {
    return {
      reference: payment.reference,
      status: "paid",
      orderId: payment.order_id,
      amount: Number(payment.amount),
      currency: payment.currency,
    };
  }

  const paystackResponse =
    await paystackRequest<PaystackVerifyResponse>(
      `/transaction/verify/${encodeURIComponent(input.reference)}`,
      "GET"
    );

  const verified = paystackResponse.data;

  if (verified.reference !== payment.reference) {
    throw new Error("Paystack reference does not match");
  }

  if (verified.status !== "success") {
    await sql`
      UPDATE payment_transactions
      SET status = 'failed',
          updated_at = NOW()
      WHERE reference = ${payment.reference}
        AND status = 'pending'
    `;

    throw new Error("Payment was not successful");
  }

  if (verified.amount !== Number(payment.amount)) {
    throw new Error("Verified payment amount does not match order amount");
  }

  if (verified.currency !== PAYMENT_CURRENCY) {
    throw new Error("Verified payment currency is invalid");
  }

  if (verified.metadata?.order_id !== payment.order_id) {
    throw new Error("Verified payment order does not match");
  }

  await sql`
    WITH paid_payment AS (
      UPDATE payment_transactions
      SET status = 'paid',
          paid_at = NOW(),
          updated_at = NOW()
      WHERE reference = ${payment.reference}
        AND user_id = ${userId}
        AND status = 'pending'
      RETURNING order_id
    )
    UPDATE orders
    SET payment_status = 'paid',
        updated_at = NOW()
    WHERE id IN (SELECT order_id FROM paid_payment)
      AND user_id = ${userId}
  `;

  const confirmedPayments = await sql`
    SELECT pt.status, o.payment_status
    FROM payment_transactions pt
    INNER JOIN orders o ON o.id = pt.order_id
    WHERE pt.reference = ${payment.reference}
      AND pt.user_id = ${userId}
    LIMIT 1
  `;

  if (
    confirmedPayments.length === 0 ||
    confirmedPayments[0].status !== "paid" ||
    confirmedPayments[0].payment_status !== "paid"
  ) {
    throw new Error("Unable to confirm payment in the database");
  }

  return {
    reference: payment.reference,
    status: "paid",
    orderId: payment.order_id,
    amount: Number(payment.amount),
    currency: PAYMENT_CURRENCY,
  };
}