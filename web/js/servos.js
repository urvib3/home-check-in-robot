// open / close buttons for each gripper servo

// buttons have data-servo="left" or "right" and data-action="open" or "close"
// onPress(cmd) gets the command to send, ex: "left open"
export function setupServoButtons(section, onPress) {
  section.querySelectorAll("[data-servo]").forEach((button) => {
    button.addEventListener("click", () => {
      onPress(`${button.dataset.servo} ${button.dataset.action}`);
    });
  });
}
