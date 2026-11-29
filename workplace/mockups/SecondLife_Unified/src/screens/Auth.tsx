import { useState } from "react";
import { useStore } from "../store";
import { Alert, Button, Card, Icon, TextInput, Tabs, Field } from "../ui";

export function Auth() {
  const s = useStore();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    region: "",
    pw: "",
    pw2: "",
    terms: false,
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState("");
  const [role,setRole] = useState<"BUYER"|"SELLER">("BUYER");
  const set = (k: string, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email))
      er.email = "Enter a valid email address, for example name@example.my.";
    if (tab === "login") {
      if (!f.pw) er.pw = "Enter your password.";
    } else {
      if (f.name.trim().length < 2) er.name = "Enter your username.";
      if (!/^[a-zA-Z0-9!@#$%^&*()?]{8,12}$/.test(f.pw))
        er.pw = "Use 8-12 characters: letters, digits or !@#$%^&*()?";
      if (f.pw2 !== f.pw) er.pw2 = "Passwords do not match.";
      if (role === "SELLER" && f.region.trim().length < 2) er.region = "Enter your state or city.";
      if (!f.terms) er.terms = "Please accept the terms to continue.";
    }
    setErr(er);
    setFormErr("");
    if (Object.keys(er).length) return;
    if (tab === "login") {
      const m = await s.login(f.email, f.pw);
      if (m) setFormErr(m);
      else {
        s.toast("Welcome back");
      }
    } else {
      const message = await s.register(f.name,f.email,f.pw,role,f.region.trim());
      if(message)setFormErr(message); else s.toast("Account created");
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-9rem)] max-w-5xl items-center gap-8 px-4 py-8 @3xl:grid-cols-2 @3xl:py-16">
      <div>
        <span className="inline-flex items-center gap-2 text-xl font-extrabold text-emerald-800">
          <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <Icon n="tag" />
          </span>
          SecondLife
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900">
          Great finds, second-hand prices.
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Make offers, pay safely, and track every order in one place.
        </p>
        <ul className="mt-6 space-y-3 text-slate-700">
          {[
            "Clear expiry on every offer",
            "Pay each seller separately",
            "Rate sellers after delivery",
          ].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span className="flex size-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                <Icon n="check" className="size-4" />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <Card className="p-5 @xl:p-8">
        <Tabs
          tabs={[
            { id: "login", label: "Log in" },
            { id: "register", label: "Create account" },
          ]}
          value={tab}
          onChange={(t) => {
            setTab(t);
            setErr({});
            setFormErr("");
          }}
        />
        <form onSubmit={submit} noValidate className="space-y-4">
          {formErr && <Alert tone="error">{formErr}</Alert>}
          {tab === "register" && (
            <TextInput
              label="Username"
              autoComplete="name"
              value={f.name}
              onChange={(e) => set("name", e.target.value)}
              error={err.name}
              placeholder="SecondLife user's name"
            />
          )}
          <TextInput
            label="Email"
            type="email"
            placeholder="secondlifeuser@example.com"
            autoComplete="email"
            value={f.email}
            onChange={(e) => set("email", e.target.value)}
            error={err.email}
          />

          <TextInput
            label="Password"
            type="password"
              placeholder="8 - 12 characters"
            maxLength={12}
            autoComplete={tab === "login" ? "current-password" : "new-password"}
            value={f.pw}
            onChange={(e) => set("pw", e.target.value)}
            error={err.pw}
          />
          {tab === "register" && (
            <TextInput
              label="Confirm password"
              type="password"
              placeholder="8 - 12 characters"
            maxLength={12}
              autoComplete="new-password"
              value={f.pw2}
              onChange={(e) => set("pw2", e.target.value)}
              error={err.pw2}
            />
          )}
          {tab === "register" && (
            <Field label="What is your role?">
              {(props) => <select {...props} value={role} onChange={e => setRole(e.target.value as "BUYER" | "SELLER")}>
                <option value="BUYER">Buyer</option>
                <option value="SELLER">Seller</option>
              </select>}
            </Field>
          )}
          {tab === "register" && role === "SELLER" && (
            <TextInput label="State / city" placeholder="e.g. Selangor or Kuala Lumpur" maxLength={120}
              required value={f.region} onChange={e => set("region",e.target.value)} error={err.region}
              hint="Your location will be shown to buyers. Do not enter your full street address." />
          )}
          {tab === "register" && (
            <div>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5 accent-emerald-700"
                  checked={f.terms}
                  onChange={(e) => set("terms", e.target.checked)}
                />
                I agree to use SecondLife responsibly
              </label>
              {err.terms && <p className="mt-1 text-sm font-medium text-red-700">{err.terms}</p>}
            </div>
          )}
          <Button type="submit" className="w-full" disabled={s.busy}>
            {s.busy ? "Please wait..." : tab === "login" ? "Log in" : "Create account"}
          </Button>
          {tab === "login" && (
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              Use your registered email and password.
            </p>
          )}
        </form>
      </Card>
    </div>
  );
}

export function Deactivated() {
  const s = useStore();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-slate-200 text-slate-700">
        <Icon n="user" className="size-7" />
      </span>
      <h1 className="text-2xl font-bold">Your account is deactivated</h1>
      <p className="mt-2 text-slate-600">
        Your listings and wishlist are hidden. You can come back any time.
      </p>
      <Button className="mt-6" onClick={() => s.reactivate()}>
        Reactivate my account
      </Button>
    </div>
  );
}
