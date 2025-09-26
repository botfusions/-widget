"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
// Yeni istemci oluşturma fonksiyonunu import ediyoruz
import { supabase } from "@/app/lib/supabaseClient"

export default function WriteralLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)
  // 'login' veya 'signup' modunu tutmak için state
  const [formMode, setFormMode] = useState<"login" | "signup">("login")

  // -------------------------
  // Kayıt
  // -------------------------
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })
    if (error) {
      setMessage(error.message)
    } else {
      setMessage("✅ Hesap oluşturuldu, e-postanızı kontrol edin!")
      // Kayıt sonrası login moduna geç
      setFormMode("login")
    }
  }

  // -------------------------
  // Login
  // -------------------------
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage("")
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) {
      setMessage(error.message)
    } else {
      router.push("/dashboard")
    }
    setLoading(false)
  }

  // -------------------------
  // Google Login (OAuth)
  // -------------------------
  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`, // Dinamik yönlendirme
      },
    })
    if (error) {
      setMessage(error.message)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    if (formMode === "login") {
      return handleLogin(e)
    }
    return handleSignup(e)
  }

  // -------------------------
  // Render
  // -------------------------
  return (
    <div className="flex flex-col items-center justify-center h-screen gap-6">
      <h1 className="text-3xl font-bold text-purple-700">Writeral Login</h1>

      <div className="w-80">
        <div className="flex border-b mb-4">
          <button
            onClick={() => setFormMode("login")}
            className={`flex-1 p-2 ${formMode === "login" ? "border-b-2 border-purple-700 font-semibold" : ""}`}
          >
            Giriş Yap
          </button>
          <button
            onClick={() => setFormMode("signup")}
            className={`flex-1 p-2 ${formMode === "signup" ? "border-b-2 border-purple-700 font-semibold" : ""}`}
          >
            Kayıt Ol
          </button>
        </div>
        
        {/* Email + Şifre formu */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {formMode === "signup" && (
            <input
              type="text"
              placeholder="Ad Soyad"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="border px-3 py-2 rounded"
              required
            />
          )}
        <input
          type="email"
          placeholder="E-posta"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border px-3 py-2 rounded"
          required
        />

        <input
          type="password"
          placeholder="Şifre"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border px-3 py-2 rounded"
          required
        />

          <button
            type="submit"
            disabled={loading}
            className="bg-purple-600 text-white p-2 rounded hover:bg-purple-700 disabled:bg-purple-300"
          >
            {loading ? "Yükleniyor..." : (formMode === "login" ? "Giriş Yap" : "Kayıt Ol")}
          </button>
        </form>
      </div>

      {/* Google Login Butonu */}
      <button
        onClick={handleGoogleLogin}
        className="bg-red-600 text-white p-2 rounded w-80"
      >
        Google ile Giriş Yap
      </button>

      {/* Hata / Mesaj */}
      {message && (
        <p className="text-sm text-red-600 mt-4">{message}</p>
      )}
    </div>
  )
}