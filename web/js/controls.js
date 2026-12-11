// buttons that drive the robot by hand: the arrow pad and the gripper buttons
import { HOLD_RENEW_MS } from "./config.js";


// ---------- arrow pad: press an arrow to move, hold it to keep going, let go to stop ----------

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


// ---------- gripper: open / close both arms, one arm at a time, or type an angle ----------

// gripper buttons have data-gripper="open" or "close" (both arms)
// one-arm buttons have data-servo="left" or "right" and data-action="open" or "close"
// go buttons have data-go="left" or "right" and send the angle typed in the box next to them
// onPress(cmd) sends the command, ex: "left open" or "right 120"
// a button turns red from the press until the robot answers, like the arrows
export function setupServoButtons(section, onPress) {
  section.querySelectorAll("[data-gripper]").forEach((button) => {
    showPress(button, () => onPress(button.dataset.gripper));
  });

  section.querySelectorAll("[data-servo]").forEach((button) => {
    showPress(button, () => onPress(`${button.dataset.servo} ${button.dataset.action}`));
  });

  section.querySelectorAll("[data-go]").forEach((button) => {
    const side = button.dataset.go;
    const input = section.querySelector(`[data-angle="${side}"]`);
    showPress(button, () => onPress(`${side} ${readAngle(input)}`));
  });
}

// whole number from the box, kept between 0 and 180 (empty box = 90)
function readAngle(input) {
  const angle = Math.round(Number(input.value || 90));
  const safe = Math.min(180, Math.max(0, Number.isNaN(angle) ? 90 : angle));
  input.value = safe;
  return safe;
}

// red from the press until send() finishes
function showPress(button, send) {
  button.addEventListener("pointerdown", () => button.classList.add("held"));
  // slid off without tapping
  button.addEventListener("pointerleave", () => button.classList.remove("held"));

  button.addEventListener("click", async () => {
    button.classList.add("held");
    await send();
    button.classList.remove("held");
  });
}
