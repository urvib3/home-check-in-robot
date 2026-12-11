// follows the same target (person or bottle) from frame to frame, and goes looking when it's out of view
import { CENTER_TOLERANCE, LOST_FRAMES, MAX_JUMP, MOVE_THRESHOLD, SEARCH_TIME_MS, SMOOTHING } from "./config.js";
import { centerOffset } from "./steering.js";

let lastOffset = null;   // where our target was last seen (-0.5 to 0.5), null = not seen yet
let lastSide = 0;        // which way it went: -1 = left, 1 = right, 0 = don't know
let missedFrames = 0;
let searchStart = 0;     // when we started turning to look for it, 0 = not searching
let smoothed = null;     // running average of our target's box, null = new target

// forget everything, call when a mission starts
export function resetTracker() {
  lastOffset = null;
  lastSide = 0;
  missedFrames = 0;
  searchStart = 0;
  smoothed = null;
}

// pick the target to follow this frame, or null if it's not in view
// stays on the same one: the one closest to where ours was last frame
// if ours is gone, give it LOST_FRAMES to come back before switching to another
// the first one (or a new one after that) is the biggest box
// robotTurning: the robot is turning, so things slide across the frame on their own
export function followTarget(things, frameWidth, robotTurning) {
  if (things.length === 0) return null;

  let target = null;
  if (lastOffset !== null) {
    let bestJump = MAX_JUMP;
    for (const thing of things) {
      const jump = Math.abs(centerOffset(thing.bbox, frameWidth) - lastOffset);
      if (jump <= bestJump) {
        target = thing;
        bestJump = jump;
      }
    }
  }
  if (!target) {
    if (lastOffset !== null && missedFrames + 1 < LOST_FRAMES) return null;
    target = biggest(things);
    smoothed = null;   // something new, start the average over
  }

  remember(centerOffset(target.bbox, frameWidth), robotTurning);
  return target;
}

// the direction it's heading: which way it's moving if it's moving,
// otherwise which side of the frame they're on
// (while the robot turns everyone slides, so only the side counts)
function remember(offset, robotTurning) {
  const moved = lastOffset !== null && Math.abs(offset - lastOffset) > MOVE_THRESHOLD;
  if (moved && !robotTurning) {
    lastSide = Math.sign(offset - lastOffset);
  } else if (Math.abs(offset) > CENTER_TOLERANCE) {
    lastSide = Math.sign(offset);
  }
  lastOffset = offset;
  missedFrames = 0;
  searchStart = 0;
}

// the closest one is probably the biggest box
function biggest(things) {
  let best = things[0];
  for (const thing of things) {
    if (area(thing) > area(best)) best = thing;
  }
  return best;
}

function area(thing) {
  const [, , w, h] = thing.bbox;
  return w * h;
}

// our target's box averaged over the last few frames, so one jumpy frame doesn't steer
export function smoothBox(bbox) {
  smoothed = smoothed ? smoothed.map((v, i) => v + SMOOTHING * (bbox[i] - v)) : bbox.slice();
  return smoothed;
}

// what to do when our target isn't in view
// a few missed frames is probably just the model, keep doing the last thing
// after that turn toward where it went (right if we never saw it, to look around)
// returns null after SEARCH_TIME_MS of looking = give up
export function lostCommand(lastCommand) {
  missedFrames++;
  if (missedFrames < LOST_FRAMES) return lastCommand;

  if (!searchStart) searchStart = performance.now();
  if (performance.now() - searchStart > SEARCH_TIME_MS) {
    resetTracker();
    return null;
  }
  return lastSide < 0 ? "left" : "right";
}

// for the status text: "left" or "right" while searching, "" otherwise
export function searchSide() {
  if (!searchStart) return "";
  return lastSide < 0 ? "left" : "right";
}
