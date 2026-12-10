// turns a detected person into a drive command for the robot
import { CENTER_TOLERANCE, CLOSE_ENOUGH } from "./config.js";

// where a box is across the frame
// -0.5 = far left edge, 0 = center, 0.5 = far right edge
export function centerOffset(bbox, frameWidth) {
  const [x, , w] = bbox;
  return (x + w / 2) / frameWidth - 0.5;
}

// left / right until the person is centered, then forward until they're close
export function chooseCommand(target, frameWidth, frameHeight) {
  if (!target) {
    return "stop";
  }
  const [, , , h] = target.bbox;
  const offset = centerOffset(target.bbox, frameWidth);

  if (offset < -CENTER_TOLERANCE) return "left";
  if (offset > CENTER_TOLERANCE) return "right";
  if (h / frameHeight < CLOSE_ENOUGH) return "forward";
  return "stop";
}
