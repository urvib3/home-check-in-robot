// gripper buttons: open / close both arms, one arm at a time, or type an angle to calibrate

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
