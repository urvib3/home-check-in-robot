// turns a detected target (person or water) into a drive command for the robot,
// follows the same target from frame to frame, and goes looking when it's out of view
import {
  CENTER_TOLERANCE, SLOW_ZONE, LOST_FRAMES, MAX_JUMP, MOVE_THRESHOLD, SEARCH_TURNS, SMOOTHING,
  TURN_MS_PER_OFFSET, MIN_TURN_MS, MAX_TURN_MS, FORWARD_MS, MIN_FORWARD_MS,
} from "./config.js";

// where a box is across the frame
// -0.5 = far left edge, 0 = center, 0.5 = far right edge
export function centerOffset(bbox, frameWidth) {
  const [x, , w] = bbox;
  return (x + w / 2) / frameWidth - 0.5;
}

// left / right until the target is centered, then forward until it's close
// aim = how to judge it (from mission.js):
//   size: "width" (box width) or "top" (box's top edge), close: that when we're there (fraction of the frame)
//   horizon: for "top", where the top is when it's far away
//   gentle: every move slow and short (maxMoveMs, maxTurnMs), for creeping up on the water
//   center: where it should end up across the frame, tolerance: how centered is centered
// turns toward it are always small nudges ("left slow") so it doesn't swing past it
// up close forward gets " slow" too so it lines up without overshooting
export function chooseCommand(bbox, frameWidth, frameHeight, aim) {
  const [, y, w] = bbox;
  // how close, 1 = there: a person by how wide their box is,
  // water by how far down the picture its top is (from the horizon to the arms)
  const closeness = aim.size === "width"
    ? w / frameWidth / aim.close
    : (y / frameHeight - aim.horizon) / (aim.close - aim.horizon);
  const offset = centerOffset(bbox, frameWidth) - aim.center;

  // far away a loose center is fine, up close it has to be lined up exactly
  const slow = closeness >= SLOW_ZONE;
  const tolerance = slow ? aim.tolerance : Math.max(aim.tolerance, CENTER_TOLERANCE);
  // 1. turn until it's lined up, longer the further off it is (ex: "left slow 150")
  if (Math.abs(offset) > tolerance) {
    const maxTurn = aim.gentle ? aim.maxTurnMs : MAX_TURN_MS;
    const turnMs = clamp(Math.abs(offset) * TURN_MS_PER_OFFSET, MIN_TURN_MS, maxTurn);
    return `${offset < 0 ? "left" : "right"} slow ${Math.round(turnMs)}`;
  }
  // 2. forward until it's close, longer the further away it is (ex: "forward 800")
  if (!slow) {
    const maxForward = aim.gentle ? aim.maxMoveMs : FORWARD_MS;
    const forwardMs = clamp((1 - closeness) * FORWARD_MS, MIN_FORWARD_MS, maxForward);
    return `forward${aim.gentle ? " slow" : ""} ${Math.round(forwardMs)}`;
  }
  // 3. slow forward the last bit
  if (closeness < 1) return "forward slow";
  // 4. there (water: the gripper closes)
  return "stop";
}

function clamp(value, low, high) {
  return Math.min(Math.max(value, low), high);
}


// ---------- following the same target ----------

let lastOffset = null;   // where our target was last seen (-0.5 to 0.5), null = not seen yet
let lastSide = 0;        // which way it went: -1 = left, 1 = right, 0 = don't know
let missedFrames = 0;
let searchStart = 0;     // when we started turning to look for it, 0 = not searching
let searchTurns = 0;     // turns sent while looking, SEARCH_TURNS = one full spin
let smoothed = null;     // running average of our target's box, null = new target
let candidate = null;    // where a new target was seen last frame, it has to show up twice

// forget everything, call when a mission starts
export function resetTracker() {
  lastOffset = null;
  lastSide = 0;
  missedFrames = 0;
  searchStart = 0;
  searchTurns = 0;
  smoothed = null;
  candidate = null;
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
    // something new: only follow it once it's in about the same spot two frames in a row,
    // one frame could be the model seeing a cup in something random
    const fresh = biggest(things);
    const at = centerOffset(fresh.bbox, frameWidth);
    const seenBefore = candidate !== null && Math.abs(at - candidate) <= MAX_JUMP;
    candidate = at;
    if (!seenBefore) return null;
    target = fresh;
    smoothed = null;   // start the average over
  }
  candidate = null;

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
  searchTurns = 0;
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

// our target's box with its size averaged over the last few frames, so one jumpy frame
// doesn't make it stop early; where it is across the frame is always this frame's,
// an averaged spot lags behind after a turn and makes it turn too far
export function smoothBox(bbox) {
  smoothed = smoothed ? smoothed.map((v, i) => v + SMOOTHING * (bbox[i] - v)) : bbox.slice();
  return [bbox[0], bbox[1], smoothed[2], smoothed[3]];
}

// what to do when our target isn't in view
// a few missed frames is probably just the model: keep going if it was going straight,
// but don't keep turning (that spins it away from something it just saw)
// after that turn toward where it went (right if we never saw it, to look around)
// returns null once it has turned all the way around (SEARCH_TURNS) = give up
export function lostCommand(lastCommand) {
  missedFrames++;
  if (missedFrames < LOST_FRAMES) {
    const turning = lastCommand.startsWith("left") || lastCommand.startsWith("right");
    return turning ? "stop" : lastCommand;
  }

  if (!searchStart) searchStart = performance.now();
  if (searchTurns >= SEARCH_TURNS) {
    resetTracker();
    return null;
  }
  return lastSide < 0 ? "left" : "right";
}

// call when a search turn was actually sent to the robot
export function countSearchTurn() {
  if (searchStart) searchTurns++;
}

// for the status text: "left" or "right" while searching, "" otherwise
export function searchSide() {
  if (!searchStart) return "";
  return lastSide < 0 ? "left" : "right";
}
