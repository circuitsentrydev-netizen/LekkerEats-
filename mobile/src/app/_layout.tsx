import { Stack } from "expo-router";
import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { StatusBar } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { apiRequest } from "../lib/api";

function PushRegistration() {
  const { user, token } = useAuth();

  useEffect(() => {
    if (!user || !token) return;

    async function registerPushToken() {
      try {
        const permission = await Notifications.getPermissionsAsync();
        const finalPermission = permission.granted
          ? permission
          : await Notifications.requestPermissionsAsync();

        if (!finalPermission.granted) return;

        const projectId =
          Constants.easConfig?.projectId ||
          Constants.expoConfig?.extra?.eas?.projectId;

        if (!projectId) {
          console.warn("Expo push notifications require an EAS projectId in app configuration.");
          return;
        }

        const pushToken = await Notifications.getExpoPushTokenAsync({ projectId });
        await apiRequest("/auth/push-token", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ token: pushToken.data }),
        });

        await Notifications.setNotificationChannelAsync("order-updates", {
          name: "Order updates",
          importance: Notifications.AndroidImportance.HIGH,
          sound: "default",
        });
      } catch (error) {
        console.warn("Push notification setup failed:", error);
      }
    }

    void registerPushToken();
  }, [user, token]);

  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <CartProvider>
        <PushRegistration />
        <StatusBar barStyle="dark-content" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: "slide_from_right",
            contentStyle: { backgroundColor: "#FFFFFF" },
          }}
        />
      </CartProvider>
    </AuthProvider>
  );
}
