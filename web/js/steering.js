// turns a detected target (person or water) into a drive command for the robot
import { CENTER_TOLERANCE, SLOW_ZONE } from "./config.js";

// where a box is across the frame
// -0.5 = far left edge, 0 = center, 0.5 = far right edge
export function centerOffset(bbox, frameWidth) {
  const [x, , w] = bbox;
  return (x + w / 2) / frameWidth - 0.5;
}

// left / right until the target is centered, then forward until it's close
// aim = how to judge it (from mission.js):
//   size: "width" or "height", close: that size when we're there (fraction of the frame)
//   center: where it should end up across the frame, tolerance: how centered is centered
// up close the moves get " slow" (ex: "left slow") so it lines up without overshooting
export function chooseCommand(bbox, frameWidth, frameHeight, aim) {
  const [, , w, h] = bbox;
  const size = aim.size === "width" ? w / frameWidth : h / frameHeight;
  const closeness = size / aim.close;   // 1 = there
  const offset = centerOffset(bbox, frameWidth) - aim.center;

  // far away a loose center is fine, up close it has to be lined up exactly
  const slow = closeness >= SLOW_ZONE;
  const tolerance = slow ? aim.tolerance : Math.max(aim.tolerance, CENTER_TOLERANCE);
  const speed = slow ? " slow" : "";

  if (offset < -tolerance) return `left${speed}`;
  if (offset > tolerance) return `right${speed}`;
  if (closeness < 1) return `forward${speed}`;
  return "stop";
}
