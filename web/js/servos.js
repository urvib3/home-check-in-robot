// zero / open / close buttons for the gripper

// buttons have data-servo="zero", "open" or "close"
// onPress(cmd) gets the command to send
export function setupServoButtons(section, onPress) {
  section.querySelectorAll("[data-servo]").forEach((button) => {
    button.addEventListener("click", () => onPress(button.dataset.servo));
  });
}
