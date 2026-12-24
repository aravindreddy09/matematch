import { useState, useEffect, useRef } from "react";
import { X, ImagePlus, Eye, EyeOff } from "lucide-react";
import { api } from "../api";
export function Logo() {
  return (
    <div className="brand">
      <img src="/mark.svg" alt="" />
      Mate<span>Match</span>
    </div>
  );
}
export function Avatar({ person: p }) {
  return p.avatar ? (
    <img className="avatar" src={p.avatar} alt="" />
  ) : (
    <span className={"avatar tone" + (p.name.charCodeAt(0) % 4)}>
      {p.name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="row between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Input({ label, icon: Icon, type = "text", ...rest }) {
  const [show, set] = useState(false);
  return (
    <label>
      {label}
      <span className="input">
        {Icon && <Icon />}
        <input type={show ? "text" : type} {...rest} />
        {type === "password" && (
          <button
            type="button"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => set(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        )}
      </span>
    </label>
  );
}
export function Photos({ value, change, max = 4 }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function upload(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    setBusy(true);
    setError("");
    try {
      if (files.length + value.length > max)
        throw Error("Upload up to " + max + " photos.");
      const urls = [];
      for (const file of files) {
        if (file.size > 5242880)
          throw Error("Each image must be 5 MB or smaller.");
        urls.push((await api("/photos", "POST", file)).url);
      }
      change([...value, ...urls]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <div className="row wrap">
        {value.map((url, i) => (
          <div className="thumb" key={url}>
            <img src={url} alt="Upload preview" />
            <button
              type="button"
              disabled={busy}
              aria-label="Remove photo"
              onClick={() => change(value.filter((_, index) => index !== i))}
            >
              <X />
            </button>
          </div>
        ))}
        {value.length < max && (
          <label className="upload">
            <ImagePlus />
            {busy ? "Uploading…" : "Add photo"}
            <input
              type="file"
              multiple={max > 1}
              accept="image/png,image/webp,image/jpeg"
              disabled={busy}
              onChange={upload}
            />
          </label>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
