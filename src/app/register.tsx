import { useState } from "react";
import { router } from "expo-router";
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

export default function RegisterScreen() {
  const { register } = useAuth();

  const [firstName, setFirst] = useState("");
  const [lastName, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !password
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must be at least 8 characters."
      );
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        password,
      });

      router.replace("/home");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Registration failed"
      );
    } finally {
      setBusy(false);
    }
  }

  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
    placeholder: string,
    secure = false,
    keyboard: any = "default"
  ) => (
    <>
      <Text style={s.label}>{label}</Text>

      <TextInput
        value={value}
        onChangeText={set}
        placeholder={placeholder}
        secureTextEntry={secure}
        keyboardType={keyboard}
        autoCapitalize={
          keyboard === "email-address"
            ? "none"
            : "sentences"
        }
        style={s.input}
      />
    </>
  );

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

      <Text style={s.title}>Create account</Text>

      <Text style={s.sub}>
        Join us for something delicious.
      </Text>

      {field(
        "First name *",
        firstName,
        setFirst,
        "First name"
      )}

      {field(
        "Last name *",
        lastName,
        setLast,
        "Last name"
      )}

      {field(
        "Email address *",
        email,
        setEmail,
        "you@example.com",
        false,
        "email-address"
      )}

      {field(
        "Phone number",
        phone,
        setPhone,
        "Phone number",
        false,
        "phone-pad"
      )}

      {field(
        "Delivery address",
        address,
        setAddress,
        "Street and suburb"
      )}

      {field(
        "Password *",
        password,
        setPassword,
        "At least 8 characters",
        true
      )}

      {field(
        "Confirm password *",
        confirm,
        setConfirm,
        "Repeat password",
        true
      )}

      {!!error && <Text style={s.error}>{error}</Text>}

      <TouchableOpacity
        style={s.button}
        onPress={submit}
        disabled={busy}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={s.buttonText}>
            Create account
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.push("/login")}
        style={s.link}
      >
        <Text style={s.linkText}>
          Already registered? Log in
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
    paddingTop: 42,
  },
  back: {
    marginBottom: 22,
  },
  brand: {
    fontSize: 24,
    fontWeight: "900",
    color: Colors.primary,
  },
  title: {
    fontSize: 30,
    fontWeight: "900",
    color: Colors.text,
    marginTop: 20,
  },
  sub: {
    color: Colors.textSecondary,
    marginTop: 8,
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
    paddingHorizontal: 14,
    color: Colors.text,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
    minHeight: 52,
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
    padding: 18,
  },
  linkText: {
    color: Colors.primary,
    fontWeight: "700",
  },
});