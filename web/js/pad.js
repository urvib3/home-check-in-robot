// arrow pad: press an arrow to move, hold it to keep going, let go to stop
import { HOLD_RENEW_MS } from "./config.js";

// arrow buttons have data-arrow="forward", "back", "left" or "right"
// onHold(cmd) runs on press and again every HOLD_RENEW_MS while held
// onRelease() runs once when the arrow is let go
export function setupPad(pad, onHold, onRelease) {
  let held = null;   // arrow being held, null = none
  let timer = null;

  // sliding to a new arrow doesn't stop in between, the new one takes over
  function press(button) {
    if (held) held.classList.remove("held");
    clearInterval(timer);

    held = button;
    held.classList.add("held");
    onHold(held.dataset.arrow);
    timer = setInterval(() => onHold(held.dataset.arrow), HOLD_RENEW_MS);
  }

  // only stop if this is the arrow currently driving
  // otherwise letting go of an old arrow would stop the new one
  function release(button) {
    if (!held || (button && button !== held)) return;
    clearInterval(timer);
    held.classList.remove("held");
    held = null;
    onRelease();
  }

  pad.querySelectorAll("[data-arrow]").forEach((button) => {
    button.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      press(button);
    });
    button.addEventListener("pointerup", () => release(button));
    button.addEventListener("pointercancel", () => release(button));
    button.addEventListener("pointerleave", () => release(button));
    // no long-press menu on the phone
    button.addEventListener("contextmenu", (e) => e.preventDefault());
  });

  // stop if the page is hidden or loses focus mid hold
  document.addEventListener("visibilitychange", () => release());
  window.addEventListener("blur", () => release());
}
