// missions: what the robot looks for and when it's there
// any device can start one, the phone on the robot (camera on) does the driving
// the phone's front (selfie) camera faces where the robot drives, the back camera faces the gripper
// person: front camera, drive forward to them
// water: back camera, back up to the bottle, close the gripper, then deliver it to a person
import {
  WATER_CLASSES, PERSON_CLOSE_WIDTH, GRAB_TOP, WATER_HORIZON, GRIPPER_CENTER, WATER_TOLERANCE, CENTER_TOLERANCE,
} from "./config.js";

// how to line up with each kind of target (see chooseCommand in steering.js)
// a person: stop when their box is wide enough, anywhere near the middle
// water: stop when its box is tall enough, right where the gripper is
const TO_PERSON = { size: "width", close: PERSON_CLOSE_WIDTH, gentle: true, maxMoveMs: 1000, maxTurnMs: 300, center: 0, tolerance: CENTER_TOLERANCE };
const TO_WATER = { size: "top", close: GRAB_TOP, horizon: WATER_HORIZON, gentle: true, maxMoveMs: 800, maxTurnMs: 200, center: GRIPPER_CENTER, tolerance: WATER_TOLERANCE };

// camera: "user" = front (selfie), "environment" = back, null = keep whatever is on
const MISSIONS = {
  idle: { label: "Ready", looksFor: [], aim: null, camera: null },
  person: { label: "Going to a person", looksFor: ["person"], aim: TO_PERSON, camera: "user" },
  water: { label: "Getting water", looksFor: WATER_CLASSES, aim: TO_WATER, camera: "environment" },
  deliver: { label: "Bringing the water", looksFor: ["person"], aim: TO_PERSON, camera: "user" },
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

// how to line up with the target, for chooseCommand()
export function aimFor(mission) {
  return MISSIONS[mission].aim;
}

// which camera the mission uses ("user" = front, "environment" = back, null = either)
export function cameraFor(mission) {
  return MISSIONS[mission].camera;
}

// true if the mission drives backward (the back camera looks behind the robot, at the gripper)
export function drivesBackward(mission) {
  return MISSIONS[mission].camera === "environment";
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
  if (target && cmd.endsWith(" slow")) return `lining up with ${thing}`;
  if (target) return `heading to ${thing}`;
  if (searching) return `looking ${searching} for ${thing}...`;
  return `looking for ${thing}...`;
}
