"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/layout/logo-mark";
import { authenticateAdmin } from "@/lib/admin-auth";
import { t } from "@/lib/i18n";
import { useAdminSessionStore } from "@/lib/stores/admin-session-store";
import { useLocaleStore } from "@/lib/stores/locale-store";

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

export default function AdminEntryPage() {
  const router = useRouter();
  const locale = useLocaleStore((state) => state.locale);
  const authenticated = useAdminSessionStore((state) => state.authenticated);
  const login = useAdminSessionStore((state) => state.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    router.replace("/admin/dashboard");
  }, [authenticated, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError("");

    const result = await authenticateAdmin({ email, password });

    if (!result.ok) {
      setError(t(locale, "admin.invalidCredentials"));
      setIsSubmitting(false);
      return;
    }

    login(result.token!);
    router.push("/admin/dashboard");
  }

  function fillCredentials() {
    setEmail("admin@admin");
    setPassword("admin");
  }

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: "linear-gradient(135deg, #f8efe6 0%, #f0e4d8 30%, #ede0d4 55%, #f5ece4 80%, #faf6f0 100%)" }}>
      {/* Ambient orbs */}
      <div
        className="pointer-events-none absolute"
        style={{
          top: "-10%", left: "-8%",
          width: "55vw", height: "55vw",
          background: "radial-gradient(circle, rgba(183,110,121,0.13) 0%, transparent 65%)",
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          bottom: "-12%", right: "-6%",
          width: "50vw", height: "50vw",
          background: "radial-gradient(circle, rgba(201,183,166,0.22) 0%, transparent 65%)",
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          top: "40%", right: "20%",
          width: "28vw", height: "28vw",
          background: "radial-gradient(circle, rgba(183,110,121,0.07) 0%, transparent 65%)",
        }}
      />

      {/* Subtle grid overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "linear-gradient(rgba(51,51,51,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(51,51,51,0.025) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1220px] flex-col px-4 py-5 sm:px-6">
        {/* Top bar */}
        <div className="flex items-center justify-between pb-5">
          <LogoMark />
          <div
            className="rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]"
            style={{
              background: "rgba(255,255,255,0.55)",
              backdropFilter: "blur(8px)",
              borderColor: "rgba(51,51,51,0.1)",
              color: "rgba(51,51,51,0.5)",
            }}
          >
            Admin
          </div>
        </div>

        {/* Center card */}
        <div className="flex flex-1 items-center justify-center py-8">
          <div
            className="w-full max-w-[26rem]"
            style={{
              opacity: mounted ? 1 : 0,
              transform: mounted ? "translateY(0)" : "translateY(16px)",
              transition: "opacity 0.45s ease, transform 0.45s ease",
            }}
          >
            {/* Glass card */}
            <div
              className="overflow-hidden"
              style={{
                background: "rgba(255,255,255,0.72)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.9)",
                boxShadow: "0 8px 32px rgba(51,30,20,0.08), 0 2px 8px rgba(51,30,20,0.04), inset 0 1px 0 rgba(255,255,255,0.9)",
              }}
            >
              {/* Card header accent stripe */}
              <div
                className="h-0.5 w-full"
                style={{
                  background: "linear-gradient(90deg, rgba(183,110,121,0.6) 0%, rgba(201,183,166,0.5) 50%, rgba(183,110,121,0.3) 100%)",
                }}
              />

              <div className="px-7 pb-7 pt-6">
                {/* Title */}
                <div className="mb-6">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.3em]" style={{ color: "rgba(183,110,121,0.8)" }}>
                    Administration
                  </p>
                  <h1 className="text-[1.75rem] font-medium tracking-[-0.035em] text-charcoal">
                    {t(locale, "admin.loginTitle")}
                  </h1>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Email field */}
                  <div className="space-y-1.5">
                    <label htmlFor="admin-email" className="block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: "rgba(51,51,51,0.48)" }}>
                      {t(locale, "admin.emailLabel")}
                    </label>
                    <div className="relative">
                      <input
                        id="admin-email"
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="username"
                        placeholder="admin@admin"
                        className="h-11 w-full border bg-white/80 px-3.5 text-[13px] text-charcoal outline-none transition-all duration-150 placeholder:text-charcoal/30"
                        style={{
                          borderColor: "rgba(51,51,51,0.15)",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = "rgba(183,110,121,0.6)";
                          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(183,110,121,0.1), 0 1px 2px rgba(0,0,0,0.03)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = "rgba(51,51,51,0.15)";
                          e.currentTarget.style.boxShadow = "0 1px 2px rgba(0,0,0,0.03)";
                        }}
                      />
                    </div>
                  </div>

                  {/* Password field */}
                  <div className="space-y-1.5">
                    <label htmlFor="admin-password" className="block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: "rgba(51,51,51,0.48)" }}>
                      {t(locale, "admin.passwordLabel")}
                    </label>
                    <div className="relative">
                      <input
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        className="h-11 w-full border bg-white/80 px-3.5 pr-11 text-[13px] text-charcoal outline-none transition-all duration-150 placeholder:text-charcoal/30"
                        style={{
                          borderColor: "rgba(51,51,51,0.15)",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = "rgba(183,110,121,0.6)";
                          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(183,110,121,0.1), 0 1px 2px rgba(0,0,0,0.03)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = "rgba(51,51,51,0.15)";
                          e.currentTarget.style.boxShadow = "0 1px 2px rgba(0,0,0,0.03)";
                        }}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-charcoal/35 transition-colors hover:text-charcoal/60"
                      >
                        <EyeIcon open={showPassword} />
                      </button>
                    </div>
                  </div>

                  {/* Error */}
                  {error ? (
                    <div
                      className="flex items-center gap-2 border px-3 py-2.5 text-[12px]"
                      role="alert"
                      style={{
                        borderColor: "rgba(142,74,67,0.25)",
                        background: "rgba(142,74,67,0.06)",
                        color: "#8E4A43",
                      }}
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 fill-current">
                        <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 3.5a.75.75 0 01.75.75v3a.75.75 0 01-1.5 0v-3A.75.75 0 018 4.5zm0 6a.75.75 0 110-1.5.75.75 0 010 1.5z" />
                      </svg>
                      {error}
                    </div>
                  ) : null}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="relative mt-1 h-11 w-full overflow-hidden text-[11px] font-semibold uppercase tracking-[0.22em] text-white transition-all duration-200 disabled:opacity-60"
                    style={{
                      background: isSubmitting
                        ? "rgba(51,51,51,0.7)"
                        : "linear-gradient(135deg, #2a2420 0%, #3d3330 100%)",
                      boxShadow: isSubmitting ? "none" : "0 2px 12px rgba(30,20,16,0.22)",
                    }}
                    onMouseEnter={(e) => {
                      if (!isSubmitting) e.currentTarget.style.background = "linear-gradient(135deg, #1e1b18 0%, #2f2a27 100%)";
                    }}
                    onMouseLeave={(e) => {
                      if (!isSubmitting) e.currentTarget.style.background = "linear-gradient(135deg, #2a2420 0%, #3d3330 100%)";
                    }}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center justify-center gap-2.5">
                        <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Connexion…
                      </span>
                    ) : (
                      t(locale, "admin.submit")
                    )}
                  </button>
                </form>

                {/* Credential hint */}
                <div className="mt-5 border-t pt-4" style={{ borderColor: "rgba(51,51,51,0.08)" }}>
                  <p className="mb-2.5 text-[9px] font-semibold uppercase tracking-[0.24em]" style={{ color: "rgba(51,51,51,0.35)" }}>
                    Identifiants par défaut
                  </p>
                  <div
                    className="space-y-0 overflow-hidden border"
                    style={{ borderColor: "rgba(51,51,51,0.1)", background: "rgba(255,255,255,0.5)" }}
                  >
                    {[
                      { label: "Email", value: "admin@admin" },
                      { label: "Mot de passe", value: "admin" },
                    ].map(({ label, value }, i) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-4 px-3 py-2"
                        style={{
                          borderTop: i > 0 ? "1px solid rgba(51,51,51,0.07)" : undefined,
                        }}
                      >
                        <span className="text-[10px] font-medium" style={{ color: "rgba(51,51,51,0.42)" }}>{label}</span>
                        <code className="font-mono text-[11px] text-charcoal/75">{value}</code>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={fillCredentials}
                    className="mt-2.5 w-full border py-2 text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors duration-150"
                    style={{
                      borderColor: "rgba(51,51,51,0.12)",
                      color: "rgba(51,51,51,0.55)",
                      background: "rgba(255,255,255,0.4)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(255,255,255,0.75)";
                      e.currentTarget.style.color = "rgba(51,51,51,0.8)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(255,255,255,0.4)";
                      e.currentTarget.style.color = "rgba(51,51,51,0.55)";
                    }}
                  >
                    ↑ Remplir automatiquement
                  </button>
                </div>
              </div>
            </div>

            {/* Footer note */}
            <p className="mt-4 text-center text-[10px]" style={{ color: "rgba(51,51,51,0.32)" }}>
              Accès réservé aux administrateurs · ZAKI MODE
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
