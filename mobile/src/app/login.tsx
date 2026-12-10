import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";

export default function LoginScreen() {
  const { login } = useAuth();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setBusy(true);

    try {
      const loggedInUser = await login(
        email.trim().toLowerCase(),
        password
      );

      if (loggedInUser.role === "driver") {
        router.replace("/driver");
      } else if (loggedInUser.role === "admin") {
        router.replace("/admin");
      } else {
        router.replace(returnTo === "checkout" ? "/checkout" : "/home");
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Login failed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={s.page}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={s.back}
      >
        <Ionicons
          name="arrow-back"
          size={23}
          color={Colors.text}
        />
      </TouchableOpacity>

      <Text style={s.brand}>LekkerEats</Text>

      <Text style={s.title}>Welcome back</Text>

      <Text style={s.sub}>
        Log in to continue to your account.
      </Text>

      <Text style={s.label}>Email address</Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        style={s.input}
      />

      <Text style={s.label}>Password</Text>

      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        style={s.input}
      />

      {!!error && <Text style={s.error}>{error}</Text>}

      <TouchableOpacity
        style={[s.button, busy && s.buttonDisabled]}
        onPress={submit}
        disabled={busy}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={s.buttonText}>Log in</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.push("/register")}
        style={s.link}
      >
        <Text style={s.linkText}>
          New to LekkerEats? Create account
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: "#fff",
    paddingTop: 50,
  },
  back: {
    marginBottom: 28,
  },
  brand: {
    fontSize: 24,
    fontWeight: "900",
    color: Colors.primary,
  },
  title: {
    fontSize: 31,
    fontWeight: "900",
    color: Colors.text,
    marginTop: 24,
  },
  sub: {
    color: Colors.textSecondary,
    marginTop: 8,
    marginBottom: 28,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    color: Colors.text,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 26,
    minHeight: 52,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
  },
  error: {
    color: Colors.error,
    marginTop: 12,
  },
  link: {
    alignItems: "center",
    padding: 20,
  },
  linkText: {
    color: Colors.primary,
    fontWeight: "700",
  },
});