import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { money } from "./model.mjs";
export const price = (n) => (n ? money(n) : "Free");
export function Btn({ primary, children, ...props }) {
  return (
    <button
      type="button"
      className={"btn" + (primary ? " primary" : "")}
      {...props}
    >
      {children}
    </button>
  );
}
export function Title({ name, text, children }) {
  return (
    <div className="title row">
      <div>
        <h1>{name}</h1>
        {text && <p>{text}</p>}
      </div>
      <div className="line">{children}</div>
    </div>
  );
}
export function Empty({ title, text, children }) {
  return (
    <section className="box centre empty">
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="line">{children}</div>
    </section>
  );
}
export function Field({ name, label, type = "text", value, items, ...rest }) {
  const props = { name, defaultValue: value, required: true, ...rest };
  return (
    <label>
      {label}
      {items ? (
        <select {...props}>
          {items.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea rows="4" {...props} />
      ) : (
        <input
          type={type}
          maxLength={type === "text" ? 85 : undefined}
          {...props}
        />
      )}
    </label>
  );
}
export function Form({ onSave, clear, save, children }) {
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        form
          .querySelectorAll("[type=checkbox]")
          .forEach((c) => (data[c.name] = c.checked));
        if ((await onSave(data)) && clear) form.reset();
      }}
    >
      {children}
      <Btn type="submit" primary>
        {save}
      </Btn>
    </form>
  );
}
export function Switch({ name, label, checked, required }) {
  return (
    <label className="check">
      <input
        type="checkbox"
        name={name}
        defaultChecked={checked}
        required={required}
      />
      {label}
    </label>
  );
}
export function Label({ children }) {
  return <span className="label">{children}</span>;
}
export function List({ title, sub, children }) {
  return (
    <section className="row box list">
      <div>
        <h3>{title}</h3>
        <p>{sub}</p>
      </div>
      <div className="line">{children}</div>
    </section>
  );
}
export function Dialog({ title, children, close, error, busy }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    ref.current.scrollTop = 0;
  }, [title, error]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-label={title}
      onClick={(e) => {
        if (!busy && e.target === ref.current) close();
      }}
    >
      <section className="stack">
        <div className="row">
          <h2>{title}</h2>
          <button
            className="icon"
            disabled={busy}
            onClick={close}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        {children}
      </section>
    </dialog>
  );
}
export function exportData(name, data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
