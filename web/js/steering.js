// turns a detected target (person or bottle) into a drive command for the robot
import { CENTER_TOLERANCE } from "./config.js";

// where a box is across the frame
// -0.5 = far left edge, 0 = center, 0.5 = far right edge
export function centerOffset(bbox, frameWidth) {
  const [x, , w] = bbox;
  return (x + w / 2) / frameWidth - 0.5;
}

// left / right until the target is centered, then forward until it's close
// closeEnough = how tall the box is when we're there (0.6 = 60% of the frame height)
export function chooseCommand(target, frameWidth, frameHeight, closeEnough) {
  if (!target) {
    return "stop";
  }
  const [, , , h] = target.bbox;
  const offset = centerOffset(target.bbox, frameWidth);

  if (offset < -CENTER_TOLERANCE) return "left";
  if (offset > CENTER_TOLERANCE) return "right";
  if (h / frameHeight < closeEnough) return "forward";
  return "stop";
}
