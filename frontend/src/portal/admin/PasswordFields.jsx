import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { PASSWORD_RULES } from "../lib/passwordRules";

export function PasswordInput({ id, value, onChange, autoComplete, autoFocus, describedBy, invalid }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        className="input pr-12 [&::-ms-reveal]:hidden"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink">
        {show ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
      </button>
    </div>
  );
}

export function PasswordRules({ value }) {
  return (
    <ul className="space-y-1 text-[12.5px]" aria-label="Password requirements">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value);
        return (
          <li key={r.label} className={`flex items-center gap-1.5 ${ok ? "text-emerald-700" : "text-muted"}`}>
            <Check className={`size-3.5 ${ok ? "" : "opacity-30"}`} aria-hidden="true" /> {r.label}
          </li>
        );
      })}
      <li className="text-muted">Avoid common words, your name and your email address. Not your current password.</li>
    </ul>
  );
}
