// missions: what the robot looks for and when it's there
// any device can start one, the phone on the robot (camera on) does the driving
// water: find a bottle, drive up to it, close the gripper, then deliver it to a person
import { WATER_CLASSES, PERSON_CLOSE, BOTTLE_CLOSE } from "./config.js";

const MISSIONS = {
  idle: { label: "Ready", looksFor: [], close: 0 },
  person: { label: "Going to a person", looksFor: ["person"], close: PERSON_CLOSE },
  water: { label: "Getting water", looksFor: WATER_CLASSES, close: BOTTLE_CLOSE },
  deliver: { label: "Bringing the water", looksFor: ["person"], close: PERSON_CLOSE },
};

// true for a mission the robot knows
export function isMission(mission) {
  return mission in MISSIONS;
}

// short name for the page, ex: "Going to a person"
export function missionLabel(mission) {
  return MISSIONS[mission].label;
}

// true if the mission looks for a person (otherwise a water bottle)
export function wantsPerson(mission) {
  return MISSIONS[mission].looksFor.includes("person");
}

// how tall the target's box is when we're there (fraction of the frame height)
export function closeEnough(mission) {
  return MISSIONS[mission].close;
}

// what the robot is doing right now, for the line under the mission name
// target = what it's going to (null if not in view), cmd = the drive command
export function progressText(mission, target, cmd, searching) {
  const thing = wantsPerson(mission) ? "the person" : "the water";
  if (target && cmd === "stop") {
    if (mission === "person") return "here with you";
    if (mission === "deliver") return "here's your water!";
    return "grabbing the water...";
  }
  if (target) return `heading to ${thing}`;
  if (searching) return `looking ${searching} for ${thing}...`;
  return `looking for ${thing}...`;
}
