/**
 * Spatial reveal animations used by mode switches and full-screen tools.
 * No third-party dependency; honors prefers-reduced-motion.
 */

export function captureRect(el) {
  if (!el || typeof el.getBoundingClientRect !== "function") return null;
  const r = el.getBoundingClientRect();
  if (!r || (!r.width && !r.height)) return null;
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
}

function insetForRect(rect, targetRect) {
  const tw = Math.max(1, targetRect?.width || window.innerWidth || document.documentElement.clientWidth || 1);
  const th = Math.max(1, targetRect?.height || window.innerHeight || document.documentElement.clientHeight || 1);
  const tLeft = targetRect?.left || 0;
  const tTop = targetRect?.top || 0;
  const tRight = targetRect?.right || (tLeft + tw);
  const tBottom = targetRect?.bottom || (tTop + th);
  const left = Math.min(tw, Math.max(0, rect.left - tLeft));
  const top = Math.min(th, Math.max(0, rect.top - tTop));
  const right = Math.max(0, Math.min(tw - left, tRight - rect.right));
  const bottom = Math.max(0, Math.min(th - top, tBottom - rect.bottom));
  const radius = Math.max(6, Math.min(14, Math.min(rect.width, rect.height) * 0.22));
  return `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius}px)`;
}

function reducedMotion() {
  return !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function clearMotionStyles(el) {
  if (!el) return;
  el.style.clipPath = "";
  el.style.opacity = "";
  el.style.transform = "";
  el.style.filter = "";
  el.style.willChange = "";
}

export function animateExpand(el, sourceRect, { duration = 520 } = {}) {
  if (!el || !sourceRect || reducedMotion() || typeof el.animate !== "function") return Promise.resolve();
  const startClip = insetForRect(sourceRect, captureRect(el));
  el.style.willChange = "clip-path, opacity, transform, filter";
  const anim = el.animate(
    [
      { clipPath: startClip, opacity: 0.35, transform: "scale(.988)", filter: "brightness(1.22)" },
      { clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1, transform: "scale(1)", filter: "brightness(1)" },
    ],
    { duration, easing: "cubic-bezier(.2,.82,.22,1)", fill: "both" }
  );
  return anim.finished.catch(() => {}).finally(() => clearMotionStyles(el));
}

export function animateCollapse(el, targetRect, { duration = 390 } = {}) {
  if (!el || !targetRect || reducedMotion() || typeof el.animate !== "function") return Promise.resolve();
  const endClip = insetForRect(targetRect, captureRect(el));
  el.style.willChange = "clip-path, opacity, transform, filter";
  const anim = el.animate(
    [
      { clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1, transform: "scale(1)", filter: "brightness(1)" },
      { clipPath: endClip, opacity: 0.15, transform: "scale(.988)", filter: "brightness(1.18)" },
    ],
    { duration, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" }
  );
  return anim.finished.catch(() => {}).finally(() => clearMotionStyles(el));
}