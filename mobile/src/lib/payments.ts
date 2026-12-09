
import { apiRequest } from "./api";

export type PaymentInitialization = {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
  amount: number;
  currency: string;
};

export type PaymentVerification = {
  reference: string;
  status: "paid";
  orderId: string;
  amount: number;
  currency: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export async function initializePayment(
  token: string,
  orderId: string
): Promise<PaymentInitialization> {
  const response = await apiRequest<ApiResponse<PaymentInitialization>>(
    "/payments/initialize",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ orderId }),
    }
  );

  if (
    !response.success ||
    !response.data?.authorizationUrl ||
    !response.data.reference
  ) {
    throw new Error(
      response.message || "Unable to initialize Paystack checkout."
    );
  }

  return response.data;
}

export async function verifyPayment(
  token: string,
  reference: string
): Promise<PaymentVerification> {
  const response = await apiRequest<ApiResponse<PaymentVerification>>(
    "/payments/verify",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reference }),
    }
  );

  if (!response.success || response.data?.status !== "paid") {
    throw new Error(
      response.message || "Payment could not be verified."
    );
  }

  return response.data;
}
