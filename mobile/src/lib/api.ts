import Constants from "expo-constants";
import { Platform } from "react-native";

const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

function getApiBaseUrl(): string {
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }

  if (Platform.OS === "web") {
    return "http://localhost:3002/api";
  }

  // Expo Go exposes the computer's LAN host through the Metro host URI.

  const hostUri = Constants.expoConfig?.hostUri;

  if (hostUri) {
    const host = new URL(`http://${hostUri}`).hostname;
    return `http://${host}:3002/api`;
  }

  // Fallback to the IP previously configured for this project.
  
  return "http://10.210.198.27:3002/api";
}

export const API_BASE_URL = getApiBaseUrl();

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error(
      `Cannot connect to LekkerEats API at ${API_BASE_URL}. Make sure the backend is running on port 3002 and your phone and computer are connected to the same Wi-Fi. Check that Windows Firewall allows Node.js on private networks.`
    );
  }

  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.message || "Request failed");
  }

  return body as T;
}
