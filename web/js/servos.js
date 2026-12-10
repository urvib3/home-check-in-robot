// open / close buttons for the claw and medicine door servos

// buttons have data-servo="claw" or "door" and data-action="open" or "close"
// onPress(cmd) gets the command to send, ex: "claw open"
export function setupServoButtons(section, onPress) {
  section.querySelectorAll("[data-servo]").forEach((button) => {
    button.addEventListener("click", () => {
      onPress(`${button.dataset.servo} ${button.dataset.action}`);
    });
  });
}
