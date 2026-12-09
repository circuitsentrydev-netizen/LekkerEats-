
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

  const hostUri = Constants.expoConfig?.hostUri;

  if (hostUri) {
    const host = new URL(`http://${hostUri}`).hostname;
    return `http://${host}:3002/api`;
  }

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
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error(
      `Cannot connect to LekkerEats API at ${API_BASE_URL}. Make sure the backend is running on port 3002 and your phone and computer are connected to the same Wi-Fi. Check that Windows Firewall allows Node.js on private networks.`
    );
  }

  const responseText = await response.text();

  let body: any = null;

  if (responseText.trim()) {
    try {
      body = JSON.parse(responseText);
    } catch {
      const preview = responseText
        .replace(/\s+/g, " ")
        .slice(0, 180);

      throw new Error(
        `The API returned a non-JSON response (HTTP ${response.status}). Response: ${preview}`
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      body?.message ||
        body?.error ||
        `Request failed with HTTP ${response.status}`
    );
  }

  return body as T;
}
