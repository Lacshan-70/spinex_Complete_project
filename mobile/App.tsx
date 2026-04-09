import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

const API = process.env.EXPO_PUBLIC_SPINEX_API ?? "http://127.0.0.1:8000";

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("doctor@spinex.local");
  const [password, setPassword] = useState("spinex-demo-2026");
  const [summary, setSummary] = useState<string>("");

  async function login() {
    const r = await fetch(`${API}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const j = await r.json();
    if (j.access_token) setToken(j.access_token);
    else setSummary(JSON.stringify(j));
  }

  useEffect(() => {
    if (!token) return;
    (async () => {
      const me = await fetch(`${API}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json());
      const patients = await fetch(`${API}/api/v1/patients`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json());
      const pid = patients[0]?.id;
      if (!pid) {
        setSummary("No patients");
        return;
      }
      const latest = await fetch(`${API}/api/v1/patients/${pid}/latest`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json());
      setSummary(JSON.stringify({ me, latest }, null, 2));
    })();
  }, [token]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <Text style={styles.title}>SPINEX mobile</Text>
      {!token ? (
        <View style={styles.form}>
          <TextInput style={styles.input} placeholder="Email" onChangeText={setEmail} value={email} />
          <TextInput
            style={styles.input}
            placeholder="Password"
            secureTextEntry
            onChangeText={setPassword}
            value={password}
          />
          <TouchableOpacity style={styles.btn} onPress={login}>
            <Text style={styles.btnText}>Sign in</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.btn} onPress={() => setToken(null)}>
          <Text style={styles.btnText}>Sign out</Text>
        </TouchableOpacity>
      )}
      <ScrollView style={styles.scroll}>
        <Text style={styles.mono}>{summary}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#070a0f", padding: 16 },
  title: { color: "#00f0ff", fontSize: 22, fontWeight: "600", marginBottom: 12 },
  form: { gap: 8 },
  input: {
    backgroundColor: "#0d1219",
    borderRadius: 12,
    padding: 12,
    color: "#fff",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  btn: {
    backgroundColor: "rgba(0,240,255,0.2)",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    marginVertical: 8,
  },
  btnText: { color: "#00f0ff", fontWeight: "600" },
  scroll: { flex: 1, marginTop: 12 },
  mono: { color: "#cbd5e1", fontSize: 11, fontFamily: "monospace" },
});
