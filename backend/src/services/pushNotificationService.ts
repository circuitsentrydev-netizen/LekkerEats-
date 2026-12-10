import sql from "../config/db";

type ExpoPushTicket = {
  status?: "ok" | "error";
  id?: string;
  message?: string;
  details?: { error?: string };
};

export async function sendOrderPushNotification(
  orderId: string,
  title: string,
  body: string
): Promise<void> {
  try {
    const customers = await sql`
      SELECT users.id, users.expo_push_token
      FROM orders
      JOIN users ON users.id = orders.user_id
      WHERE orders.id = ${orderId}
        AND users.expo_push_token IS NOT NULL
      LIMIT 1
    `;

    const customer = customers[0];
    const token = customer?.expo_push_token;

    if (
      typeof token !== "string" ||
      !/^(Expo|Exponent)PushToken\\[[^\\]]+\\]$/.test(token)
    ) {
      return;
    }

    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: token,
        title,
        body,
        sound: "default",
        priority: "high",
        channelId: "order-updates",
        data: { orderId },
      }),
    });

    if (!response.ok) {
      console.warn("Expo push notification was not accepted:", response.status);
      return;
    }

    const result = (await response.json()) as {
      data?: ExpoPushTicket | ExpoPushTicket[];
    };
    const ticket = Array.isArray(result.data) ? result.data[0] : result.data;

    if (ticket?.status === "error") {
      console.warn("Expo push ticket error:", ticket.message, ticket.details?.error);

      if (ticket.details?.error === "DeviceNotRegistered") {
        await sql`
          UPDATE users
          SET expo_push_token = NULL
          WHERE id = ${customer.id}
            AND expo_push_token = ${token}
        `;
      }
    }
  } catch (error) {
    console.warn("Order push notification failed:", error);
  }
}
