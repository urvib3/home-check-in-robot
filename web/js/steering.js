// turns a detected person into a drive command for the robot
import { CENTER_TOLERANCE, CLOSE_ENOUGH } from "./config.js";

// follow the biggest box, that's probably the closest person
export function pickTarget(people) {
  let target = null;
  for (const person of people) {
    if (!target || area(person) > area(target)) {
      target = person;
    }
  }
  return target;
}

function area(person) {
  const [, , w, h] = person.bbox;
  return w * h;
}

// left / right until the person is centered, then forward until they're close
export function chooseCommand(target, frameWidth, frameHeight) {
  if (!target) {
    return "stop";
  }
  const [x, , w, h] = target.bbox;

  // -0.5 = far left edge, 0 = center, 0.5 = far right edge
  const offset = (x + w / 2) / frameWidth - 0.5;

  if (offset < -CENTER_TOLERANCE) return "left";
  if (offset > CENTER_TOLERANCE) return "right";
  if (h / frameHeight < CLOSE_ENOUGH) return "forward";
  return "stop";
}
