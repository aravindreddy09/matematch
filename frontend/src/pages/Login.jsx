import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft, ChevronRight,
  Mail,
  LockKeyhole,
  ArrowRight,
  UserRound,
  Phone,
  KeyRound,
} from "lucide-react";
import { Input, Logo } from "../components/UI";
import { api } from "../api";
const rooms = [
  "1522708323590-d24dbb6b0267",
  "1600210492486-724fe5c67fb0",
  "1493809842364-78817add7ffb",
  "1505693416388-ac5ce068fe85",
];

function RoomGallery() {
  const [slide, show] = useState(0);
  return (
    <aside aria-label="Room inspiration">
      <img key={slide} src={`/${rooms[slide]}.jpg`} alt="" />
      <div className="gallery-copy">
        <h1>Find your space.<br /><em>Meet your people.</em></h1>
        <div className="gallery-controls row">
          <span aria-live="polite">0{slide + 1} / 0{rooms.length}</span>
          <span className="track"><i style={{left: slide * 25 + "%"}} /></span>
          <button aria-label="Previous room" onClick={() => show((slide + rooms.length - 1) % rooms.length)}><ChevronLeft /></button>
          <button aria-label="Next room" onClick={() => show((slide + 1) % rooms.length)}><ChevronRight /></button>
        </div>
      </div>
    </aside>
  );
}

export default function Login({ mode, demo, enter }) {
  const login = mode === "login",
    register = mode === "register";
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [code, setCode] = useState("");
  async function submit(e, sample = false) {
    e.preventDefault();
    const body = sample
      ? {}
      : Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setErr("");
    try {
      if (!login && body.password !== body.confirm)
        throw Error("The passwords do not match.");
      delete body.confirm;
      const result = await api(sample ? "/demo" : "/" + mode, "POST", body);
      if (result.code) setCode(result.code);
      else {
        enter(result);
      }
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <RoomGallery />
      <section>
        <div className="authform">
          <Logo />
          {code ? (
            <>
              <h1>Save your recovery code</h1>
              <p>
                Keep this somewhere private. You’ll need it to reset your
                password. This code is shown once.
              </p>
              <code>{code}</code>
              <Link to="/login" className="primary">
                Continue to login <ArrowRight />
              </Link>
            </>
          ) : (
            <>
              <h1>
                {login
                  ? "Welcome back"
                  : register
                    ? "Create account"
                    : "Reset password"}
              </h1>
              <p>
                {login
                  ? "Log in to explore rooms and roommates."
                  : register
                    ? "Start your search for a compatible roommate."
                    : "Use the recovery code you saved when you signed up."}
              </p>
              <form onSubmit={submit} className="stack">
                {register && (
                  <Input
                    label="Full name"
                    name="name"
                    icon={UserRound}
                    autoComplete="name"
                    required
                    placeholder="Your full name"
                    maxLength={60}
                  />
                )}
                <Input
                  label="Email address"
                  icon={Mail}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                />
                {register && (
                  <Input
                    label="Phone number"
                    name="phone"
                    icon={Phone}
                    type="tel"
                    pattern="[0-9]{10}"
                    placeholder="10-digit mobile number"
                    required
                  />
                )}
                {mode === "reset" && (
                  <Input
                    name="code"
                    label="Recovery code"
                    icon={KeyRound}
                    required
                  />
                )}
                <Input
                  name="password"
                  label={mode === "reset" ? "New password" : "Password"}
                  icon={LockKeyhole}
                  type="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete={login ? "current-password" : "new-password"}
                  placeholder={
                    login ? "Enter your password" : "At least 8 characters"
                  }
                  required
                />
                {login ? (
                  <Link className="forgot" to="/reset">
                    Forgot password?
                  </Link>
                ) : (
                  <Input
                    label="Confirm password"
                    name="confirm"
                    type="password"
                    icon={LockKeyhole}
                    autoComplete="new-password"
                    required
                    placeholder="Repeat your password"
                  />
                )}
                {err && (
                  <div className="error" role="alert">
                    {err}
                  </div>
                )}
                <button disabled={busy} className="primary">
                  {login
                    ? "Log in"
                    : register
                      ? "Create account"
                      : "Reset password"}
                  <ArrowRight />
                </button>
                {demo && login && (
                  <>
                    <div className="or">or</div>
                    <button
                      type="button"
                      className="outline"
                      disabled={busy}
                      onClick={(e) => submit(e, true)}
                    >
                      Explore shared demo
                    </button>
                  </>
                )}
              </form>
              <p className="center">
                {login
                  ? "New to MateMatch? "
                  : register
                    ? "Already have an account? "
                    : ""}
                <Link to={login ? "/register" : "/login"}>
                  {login ? "Create account" : "Back to login"}
                </Link>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
