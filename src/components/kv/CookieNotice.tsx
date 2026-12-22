import { useEffect, useState } from "react";
import { CookieChoice, getChoice, saveChoice } from "@/lib/analytics";

export const OPEN_COOKIE_NOTICE = "kv-open-cookie-notice";

const CookieNotice = () => {
  const [open, setOpen] = useState(() => getChoice() === null);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_NOTICE, show);
    return () => window.removeEventListener(OPEN_COOKIE_NOTICE, show);
  }, []);

  if (!open) return null;

  const choose = (choice: CookieChoice) => {
    saveChoice(choice);
    setOpen(false);
  };

  const button = "flex-1 px-5 py-3 font-display text-[12px] font-bold tracking-[0.1em] uppercase border-2 border-foreground transition-colors";

  return (
    <section
      aria-label="Cookie notice"
      className="fixed z-[300] bottom-0 left-0 right-0 sm:right-auto sm:bottom-6 sm:left-6 sm:max-w-[400px] bg-background text-foreground border-2 border-border p-5"
    >
      <p className="text-[14px] leading-[1.6] mb-4">
        This site uses Google Analytics and Microsoft Clarity cookies to see how people use it.{" "}
        <a href="/privacy" className="text-pop underline">Privacy details</a>
      </p>
      <div className="flex gap-3">
        <button type="button" onClick={() => choose("denied")} className={`${button} bg-background text-foreground hover:bg-muted`}>
          Decline
        </button>
        <button type="button" onClick={() => choose("granted")} className={`${button} bg-foreground text-background hover:bg-pop hover:border-pop`}>
          Accept
        </button>
      </div>
    </section>
  );
};

export default CookieNotice;
