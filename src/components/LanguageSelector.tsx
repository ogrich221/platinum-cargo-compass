import { useEffect, useState } from "react";
import { Globe } from "lucide-react";

export const LANGUAGES = [
  ["en", "English"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"],
  ["pt", "Português"], ["it", "Italiano"], ["ko", "한국어"], ["zh-CN", "中文"],
  ["ja", "日本語"], ["ru", "Русский"], ["hi", "हिन्दी"], ["tr", "Türkçe"],
] as const;

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: { translate: { TranslateElement: new (o: object, id: string) => unknown } };
  }
}

function readLang() {
  const m = document.cookie.match(/googtrans=\/[^/]+\/([^;]+)/);
  return m?.[1] ?? "en";
}

function setCookie(value: string) {
  const host = window.location.hostname;
  const expire = value ? "" : "; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  document.cookie = `googtrans=${value}; path=/${expire}`;
  document.cookie = `googtrans=${value}; path=/; domain=${host}${expire}`;
  document.cookie = `googtrans=${value}; path=/; domain=.${host}${expire}`;
}

export function LanguageSelector() {
  const [lang, setLang] = useState("en");

  useEffect(() => {
    setLang(readLang());
    if (document.getElementById("gt-script")) return;
    window.googleTranslateElementInit = () => {
      if (window.google) new window.google.translate.TranslateElement({ pageLanguage: "en", autoDisplay: false }, "gt-element");
    };
    const s = document.createElement("script");
    s.id = "gt-script";
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    document.body.appendChild(s);
  }, []);

  const change = (code: string) => {
    setLang(code);
    setCookie(code === "en" ? "" : `/en/${code}`);
    window.location.reload();
  };

  return (
    <label className="glass-dark notranslate inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-2 text-sm" translate="no">
      <Globe className="h-4 w-4 text-accent" aria-hidden />
      <span className="sr-only">Language</span>
      <select
        aria-label="Language"
        value={lang}
        onChange={(e) => change(e.target.value)}
        className="bg-transparent text-ink-foreground outline-hidden [&>option]:text-foreground"
      >
        {LANGUAGES.map(([code, name]) => (
          <option key={code} value={code}>{name}</option>
        ))}
      </select>
      <div id="gt-element" className="hidden" />
    </label>
  );
}
