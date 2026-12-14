import { useEffect, useRef } from "react";
const focusable =
  'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export default function useFocusTrap(onClose) {
  const root = useRef(null);
  useEffect(() => {
    const el = root.current;
    el?.querySelector(focusable)?.focus();
    const key = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...el.querySelectorAll(focusable)];
      if (!items.length) return;
      const first = items[0],
        last = items.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    el?.addEventListener("keydown", key);
    return () => el?.removeEventListener("keydown", key);
  }, [onClose]);
  return root;
}
