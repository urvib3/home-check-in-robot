// follows the same person from frame to frame, and goes looking when they walk out of view
import { CENTER_TOLERANCE, LOST_FRAMES, MAX_JUMP, MOVE_THRESHOLD, SEARCH_TIME_MS } from "./config.js";
import { centerOffset } from "./steering.js";

let lastOffset = null;   // where our person was last seen (-0.5 to 0.5), null = no one yet
let lastSide = 0;        // which way they went: -1 = left, 1 = right, 0 = don't know
let missedFrames = 0;
let searchStart = 0;     // when we started turning to look for them, 0 = not searching

// forget everyone, call when driving starts
export function resetTracker() {
  lastOffset = null;
  lastSide = 0;
  missedFrames = 0;
  searchStart = 0;
}

// pick the person to follow this frame, or null if they're not in view
// stays on the same person: the one closest to where ours was last frame
// if ours is gone, give them LOST_FRAMES to come back before switching to someone else
// first person (or someone new after that) is the biggest box
// robotTurning: the robot is turning, so people slide across the frame on their own
export function followTarget(people, frameWidth, robotTurning) {
  if (people.length === 0) return null;

  let target = null;
  if (lastOffset !== null) {
    let bestJump = MAX_JUMP;
    for (const person of people) {
      const jump = Math.abs(centerOffset(person.bbox, frameWidth) - lastOffset);
      if (jump <= bestJump) {
        target = person;
        bestJump = jump;
      }
    }
  }
  if (!target) {
    if (lastOffset !== null && missedFrames + 1 < LOST_FRAMES) return null;
    target = biggest(people);
  }

  remember(centerOffset(target.bbox, frameWidth), robotTurning);
  return target;
}

// the direction they're heading: which way they're moving if they're moving,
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

// closest person is probably the one with the biggest box
function biggest(people) {
  let best = people[0];
  for (const person of people) {
    if (area(person) > area(best)) best = person;
  }
  return best;
}

function area(person) {
  const [, , w, h] = person.bbox;
  return w * h;
}

// what to do when our person isn't in view
// a few missed frames is probably just the model, keep doing the last thing
// after that turn toward where they went, give up after SEARCH_TIME_MS
export function lostCommand(lastCommand) {
  missedFrames++;
  if (missedFrames < LOST_FRAMES) return lastCommand;

  if (!searchStart) searchStart = performance.now();
  if (lastSide === 0 || performance.now() - searchStart > SEARCH_TIME_MS) {
    resetTracker();
    return "stop";
  }
  return lastSide < 0 ? "left" : "right";
}

// for the status text: "left" or "right" while searching, "" otherwise
export function searchSide() {
  if (!searchStart) return "";
  return lastSide < 0 ? "left" : "right";
}
