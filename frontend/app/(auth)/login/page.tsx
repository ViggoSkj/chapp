"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mockApi } from "../../lib/mock/api";

// Mock sign-in: any non-empty username and password continue to Today.
// The real Neuron login (app/api/auth) is wired back in with the backend overhaul.
export default function LoginPage() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (form: FormData) => {
    setBusy(true);
    const { ok } = await mockApi.signIn(String(form.get("username") ?? ""), String(form.get("password") ?? ""));
    setBusy(false);
    if (ok) router.push("/");
    else setFailed(true);
  };

  return <div className="app" style={{ alignItems: "center", justifyContent: "center", padding: "40px 20px", background: "#EEF1FF" }}>
    <div className="stack" style={{ gap: 24, width: "100%", maxWidth: 460 }}>
      <Link className="logo" href="/" style={{ alignSelf: "center" }}><span className="lmark">文</span>mando</Link>
      <form className="card" style={{ padding: 32, gap: 18 }} action={submit}>
        <span className="eyebrow">Your Mandarin workspace</span>
        <h1 className="title" style={{ fontSize: 38 }}>Welcome back.</h1>
        <p>Sign in with your Neuron username and password. Your answers, library and XP follow your login.</p>
        {failed && <div className="toast" style={{ background: "#FFD2DE" }} role="alert"><b>That didn’t work.</b><span>Check the username and password and try again.</span></div>}
        <label className="field">Username<input name="username" autoComplete="username" /></label>
        <label className="field">Password<input name="password" type="password" autoComplete="current-password" /></label>
        <button className="btn blue" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <span className="small muted">Sample mode: any username and password work.</span>
      </form>
      <div className="row center" style={{ gap: 8 }} aria-hidden="true">
        <span className="sticker" style={{ background: "#FFC531", transform: "rotate(-6deg)" }}>学</span>
        <span className="sticker" style={{ background: "#19C39A", transform: "rotate(4deg)" }}>听</span>
        <span className="sticker" style={{ background: "#FF5C8A", transform: "rotate(-3deg)" }}>写</span>
        <span className="sticker" style={{ background: "#DCE3FF", transform: "rotate(5deg)" }}>说</span>
      </div>
    </div>
  </div>;
}
