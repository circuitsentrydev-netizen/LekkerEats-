import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import * as SecureStore from "expo-secure-store";
import { apiRequest } from "../lib/api";

export type User = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  role: string;
  address?: string | null;
};

type AuthResult = {
  success: boolean;
  token: string;
  user: User;
  message: string;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (values: Record<string, string>) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const savedToken = await SecureStore.getItemAsync("lekker_token");
        const savedUser = await SecureStore.getItemAsync("lekker_user");

        if (savedToken && savedUser) {
          const parsedUser = JSON.parse(savedUser) as User;

          setToken(savedToken);
          setUser(parsedUser);
        }
      } catch (error) {
        console.error("Session restoration failed:", error);
        await SecureStore.deleteItemAsync("lekker_token");
        await SecureStore.deleteItemAsync("lekker_user");
      } finally {
        setLoading(false);
      }
    }

    void restoreSession();
  }, []);

  async function save(result: AuthResult): Promise<void> {
    await SecureStore.setItemAsync(
      "lekker_token",
      result.token
    );

    await SecureStore.setItemAsync(
      "lekker_user",
      JSON.stringify(result.user)
    );

    setToken(result.token);
    setUser(result.user);
  }

  async function login(
    email: string,
    password: string
  ): Promise<User> {
    const result = await apiRequest<AuthResult>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      }
    );

    await save(result);

    return result.user;
  }

  async function register(
    values: Record<string, string>
  ): Promise<void> {
    const result = await apiRequest<AuthResult>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify(values),
      }
    );

    await save(result);
  }

  async function updateUser(updatedUser: User): Promise<void> {
    await SecureStore.setItemAsync(
      "lekker_user",
      JSON.stringify(updatedUser)
    );

    setUser(updatedUser);
  }

  async function logout(): Promise<void> {
    if (token) {
      try {
        await apiRequest("/auth/push-token", {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (error) {
        console.warn("Could not unregister push notifications during logout:", error);
      }
    }

    await SecureStore.deleteItemAsync("lekker_token");
    await SecureStore.deleteItemAsync("lekker_user");

    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}