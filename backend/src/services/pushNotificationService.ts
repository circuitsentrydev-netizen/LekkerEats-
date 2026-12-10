import sql from "../config/db";

export async function sendOrderPushNotification(
  orderId: string,
  title: string,
  body: string
): Promise<void> {
  try {
    const customers = await sql`
      SELECT users.expo_push_token
      FROM orders
      JOIN users ON users.id = orders.user_id
      WHERE orders.id = ${orderId}
        AND users.expo_push_token IS NOT NULL
      LIMIT 1
    `;

    const token = customers[0]?.expo_push_token;
    if (typeof token !== "string" || !/^(Expo|Exponent)PushToken\[.+\]$/.test(token)) {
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
    }
  } catch (error) {
    console.warn("Order push notification failed:", error);
  }
}
