// open / close buttons for each gripper servo

// buttons have data-servo="left" or "right" and data-action="open" or "close"
// onPress(cmd) sends the command, ex: "left open"
// a button turns red from the press until the robot answers, like the arrows
export function setupServoButtons(section, onPress) {
  section.querySelectorAll("[data-servo]").forEach((button) => {
    button.addEventListener("pointerdown", () => button.classList.add("held"));
    // slid off without tapping
    button.addEventListener("pointerleave", () => button.classList.remove("held"));

    button.addEventListener("click", async () => {
      button.classList.add("held");
      await onPress(`${button.dataset.servo} ${button.dataset.action}`);
      button.classList.remove("held");
    });
  });
}
