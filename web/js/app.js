// main page: missions, heart rate, camera, drive pad and gripper
// the phone on the robot turns its camera on and does the driving for a mission
// any other device (like a laptop) starts and stops missions through the cloud,
// and the phone picks them up from the robot's "status" variable
import {
  SEND_INTERVAL_MS, SETTLE_MS,
  DEFAULT_MOVE_MS, DEFAULT_TURN_MS, MISSION_SETTLE_MS, MIN_SCORE, WATER_CLASSES, WATER_MIN_SCORE, RED_BOTTOM, RED_MIN_SHARE,
  GRAB_FRAMES, GRAB_NUDGES, GRAB_NUDGE_MS, GRAB_WAIT_MS, GRAB_IF_LOST, GRAB_TOP,
} from "./config.js";
import { startCamera, loadModel, detectObjects, findRedCup, pick, drawDetections } from "./vision.js";
import {
  chooseCommand, followTarget, smoothBox, lostCommand, resetTracker, searchSide, countSearchTurn,
  centerOffset,
} from "./steering.js";
import { setupPad, setupServoButtons } from "./controls.js";
import { showPulse } from "./heart.js";
import {
  isMission, missionLabel, wantsPerson, aimFor, cameraFor, drivesBackward, progressText,
} from "./mission.js";
import {
  hasToken, sendDrive, sendServo, sendMission, sendLed, sendReport, sendMeasure, startStatus,
} from "./particle.js";

const video = document.getElementById("video");
const overlay = document.getElementById("overlay");
const commandText = document.getElementById("command");
const steerLog = document.getElementById("steer-log");
const cameraOff = document.getElementById("camera-off");
const cameraBtn = document.getElementById("camera-btn");
const flipBtn = document.getElementById("flip-btn");
const flipLabel = document.getElementById("flip-label");
const modelStatus = document.getElementById("model-status");
const connection = document.getElementById("connection");
const missionLabelText = document.getElementById("mission-label");
const missionDetail = document.getElementById("mission-detail");
const missionButtons = document.querySelectorAll("[data-mission]");
const stopBtn = document.getElementById("stop-btn");
const linkStatus = document.getElementById("link-status");
const seeingText = document.getElementById("seeing");
const fpsText = document.getElementById("fps");

let modelReady = false;
let cameraOn = false;              // true = this device is the robot's eyes and drives missions
// "user" = front (selfie) camera, looks where the robot drives
// "environment" = back camera, looks behind the robot at the gripper
let facingMode = "user";

// the mission now, and when this page last changed it
let mission = "idle";
let missionChangedAt = 0;
let grabbing = false;              // closing the gripper on the bottle, don't drive
let linedUpFrames = 0;             // frames in a row the water has been lined up to grab
let waterCloseness = 0;            // how far down the picture the water's top was last seen

// debug switches: swap left and right for a camera if the robot turns the wrong way with it
const swapBoxes = {
  user: document.getElementById("swap-front"),
  environment: document.getElementById("swap-back"),
};
for (const [facing, box] of Object.entries(swapBoxes)) {
  box.checked = localStorage.getItem(`swap-${facing}`) === "1";
  box.addEventListener("change", () => localStorage.setItem(`swap-${facing}`, box.checked ? "1" : "0"));
}

// "left" -> "right" and back, when the switch for this camera is on
function swapTurn(cmd) {
  if (!swapBoxes[facingMode].checked) return cmd;
  if (cmd.startsWith("left")) return cmd.replace("left", "right");
  if (cmd.startsWith("right")) return cmd.replace("right", "left");
  return cmd;
}

// what the robot's led is doing: "dim" (light blue), "flash" (looking) or "bright" (going to it)
let ledState = "dim";

// true once this mission's result went to the dashboard, so it's only counted once
let reported = false;

// what we're doing now
let currentCommand = "stop";

// sending state, only one cloud call at a time
let sending = false;
let lastCall = Promise.resolve();
let lastSentCommand = null;
let lastSendTime = 0;
let sentCount = 0;

// fps counter
let frameCount = 0;
let fpsTime = performance.now();

let wakeLock = null;

// bumps every time the camera starts so an old loop knows to stop
let loopId = 0;

// true while the camera switches front <-> back, nothing drives off a half-switched camera
let switching = false;


// ---------- status text ----------

function setLinkStatus(text, type) {
  linkStatus.textContent = text;
  linkStatus.className = type || "";
}

// the pill in the corner: "online", "offline" or "" (gray)
function setConnection(text, state) {
  connection.textContent = text;
  connection.className = `pill ${state}`;
}

function setDetail(text) {
  missionDetail.textContent = text;
}

// mission name, highlighted button, and what's going on under it
function showMission() {
  missionLabelText.textContent = missionLabel(mission);
  missionButtons.forEach((button) => {
    // delivering is still the water mission
    const active = button.dataset.mission === (mission === "deliver" ? "water" : mission);
    button.classList.toggle("active", active);
  });
  commandText.hidden = !cameraOn || mission === "idle";

  if (mission === "idle") {
    setDetail("pick a mission");
  } else if (!cameraOn) {
    setDetail("the phone on the robot is driving");
  }
}


// ---------- sending to the robot ----------

// waits for the last call so commands land in order (a stop never beats a move)
// stop and look: no steering from pictures taken before this (the robot was still moving)
let lookAfter = 0;

// how long the robot runs a command: a turn DEFAULT_TURN_MS, a move DEFAULT_MOVE_MS
function moveMs(cmd) {
  const ms = parseInt(cmd.split(" ").pop(), 10);
  if (!Number.isNaN(ms)) return ms;
  if (cmd === "stop") return 0;
  const turn = cmd.startsWith("left") || cmd.startsWith("right");
  return turn ? DEFAULT_TURN_MS : DEFAULT_MOVE_MS;
}

function send(cmd) {
  lastCall = lastCall.then(() => sendNow(cmd));
  return lastCall;
}

async function sendNow(cmd) {
  sending = true;
  lastSendTime = performance.now();
  try {
    await sendDrive(cmd);
    // the robot is moving now: look again once it's done and the picture has caught up
    // (water only, going to a person keeps moving and re-checking like the arrow pad)
    lookAfter = wantsPerson(mission) ? 0 : performance.now() + moveMs(cmd) + SETTLE_MS;
    lastSentCommand = cmd;
    sentCount++;
    setLinkStatus(`sent ${cmd} (#${sentCount})`, "ok");
  } catch (e) {
    // send again next time instead of thinking it worked
    lastSentCommand = null;
    setLinkStatus(e.message, "error");
  } finally {
    sending = false;
  }
}

// keep renewing moves every SEND_INTERVAL_MS, but only send "stop" once
// returns true if it sent
function maybeSend(cmd) {
  if (sending) return false;
  if (cmd === "stop" && lastSentCommand === "stop") return false;
  if (performance.now() - lastSendTime < SEND_INTERVAL_MS) return false;
  send(cmd);
  return true;
}

// no token built into the page, true = can't send
function noToken() {
  if (hasToken()) return false;
  setConnection("no token", "offline");
  setLinkStatus("no token, add the PARTICLE_TOKEN repo secret and redeploy", "error");
  return true;
}


// ---------- missions ----------

// a button on this page: change it here right away, then tell the robot
// so the phone on the robot (or this page, if it's the phone) picks it up
async function startMission(next) {
  if (noToken()) return;
  applyMission(next);
  try {
    await sendMission(next);
    setLinkStatus(`mission: ${next}`, "ok");
  } catch (e) {
    setLinkStatus(e.message, "error");
  }
}

// switch to a new mission, from a button or from the robot's status
function applyMission(next) {
  missionChangedAt = performance.now();
  if (next === mission) return;

  mission = next;
  resetTracker();
  currentCommand = "stop";
  lastSentCommand = null;
  grabbing = false;
  linedUpFrames = 0;
  waterCloseness = 0;
  // the robot sets its own led for a new mission: flashing while it looks, light blue when idle
  ledState = next === "idle" ? "dim" : "flash";
  reported = false;

  // the eyes get the robot ready: open the gripper for the bottle, stop when done,
  // and switch to the camera facing the way this mission goes
  if (cameraOn && next === "water") moveGripper("open");
  if (cameraOn && next === "idle") send("stop");
  if (cameraOn && cameraFor(next)) useCamera(cameraFor(next));
  showMission();
}

// the bottle is in the gripper: close it, then go find a person
async function grabBottle() {
  if (grabbing) return;
  grabbing = true;
  linedUpFrames = 0;
  setDetail("grabbing the water...");
  // close and stop at the same time, waiting for one then the other is too late
  await Promise.all([send("stop"), moveGripper("close")]);

  // a last little push back so the water sits all the way between the arms
  for (let i = 0; i < GRAB_NUDGES; i++) {
    await send("back");
    await wait(GRAB_NUDGE_MS);
  }
  await wait(GRAB_WAIT_MS);
  // still on the water mission (no one pressed stop meanwhile)
  if (mission === "water") {
    await startMission("deliver");
  }
  grabbing = false;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// the robot's led, only sent when it changes
function setLed(state) {
  if (state === ledState) return;
  ledState = state;
  sendLed(state).catch(() => {
    // try again next frame
    ledState = null;
  });
}

// debug: the last few decisions and why, ex: "left (at -0.31, 42% wide, 60% tall)"
// at = where it is across the frame, -0.5 left edge, 0 center, 0.5 right edge
const steerHistory = [];
function logSteering(box, cmd) {
  let why = "not in view";
  if (box) {
    const at = centerOffset(box, video.videoWidth).toFixed(2);
    const wide = Math.round((box[2] / video.videoWidth) * 100);
    const tall = Math.round((box[3] / video.videoHeight) * 100);
    why = `at ${at}, ${wide}% wide, ${tall}% tall`;
  }
  steerHistory.unshift(`${cmd} (${why})`);
  steerHistory.length = Math.min(steerHistory.length, 6);
  steerLog.textContent = steerHistory.join("\n");
}

// count how the mission went on the dashboard, once per mission
function report(what) {
  if (reported) return;
  reported = true;
  sendReport(what).catch((e) => setLinkStatus(e.message, "error"));
}

// looked everywhere and found nothing, end the mission
function giveUp() {
  report("failed");
  const thing = wantsPerson(mission) ? "anyone" : "any water";
  startMission("idle");
  setDetail(`couldn't find ${thing}`);
}

missionButtons.forEach((button) => {
  button.addEventListener("click", () => startMission(button.dataset.mission));
});

// stop the mission and the motors
stopBtn.addEventListener("click", () => {
  if (noToken()) return;
  startMission("idle");
  send("stop");
});


// ---------- robot status: online, mission, heart rate ----------

function onStatus(status) {
  setConnection("online", "online");
  showPulse(status.pulse);

  // the mission someone else started (a read right after our own button can be old)
  const settled = performance.now() - missionChangedAt > MISSION_SETTLE_MS;
  if (settled && isMission(status.mission) && status.mission !== mission) {
    applyMission(status.mission);
  }
}

function onStatusError(e) {
  setConnection("offline", "offline");
  setLinkStatus(`can't reach the robot: ${e.message}`, "error");
}


// ---------- detection loop (only on the phone with the camera on) ----------

async function detectLoop(id) {
  if (!cameraOn || id !== loopId) return;

  if (modelReady && video.readyState >= 2 && !switching) {
    const frameTime = performance.now();
    const objects = await detectObjects(video);

    // the camera switched while the model was looking, this frame is from the old one
    if (switching || id !== loopId || video.videoWidth === 0) {
      requestAnimationFrame(() => detectLoop(id));
      return;
    }
    const people = pick(objects, ["person"], MIN_SCORE);
    // water: a red cup by color if there is one (works up close), otherwise what the model sees
    const redCup = mission === "water" ? findRedCup(video, RED_BOTTOM, RED_MIN_SHARE) : null;
    const water = redCup ? [redCup] : pick(objects, WATER_CLASSES, WATER_MIN_SCORE);
    seeingText.textContent = `${people.length} people, ${water.length} water`;

    // on a mission: only boxes for what we're looking for, and drive to it
    if (mission !== "idle" && !grabbing) {
      const things = wantsPerson(mission) ? people : water;
      // only steer from a picture taken after the last move finished (stop and look)
      const target = frameTime >= lookAfter ? driveToward(things) : null;
      drawDetections(overlay, video, things, target);
    } else {
      drawDetections(overlay, video, people.concat(water), null);
    }
    countFrame();
  }

  requestAnimationFrame(() => detectLoop(id));
}

// one step toward the target, returns the target (null if not in view)
function driveToward(things) {
  const turning = currentCommand.startsWith("left") || currentCommand.startsWith("right");
  const target = followTarget(things, video.videoWidth, turning);

  // in view: steer toward it (off the averaged box), otherwise go look where it went
  // a person: steer off this frame's box like the original; water: size averaged over frames
  const box = target ? (wantsPerson(mission) ? target.bbox : smoothBox(target.bbox)) : null;
  const cmd = box
    ? chooseCommand(box, video.videoWidth, video.videoHeight, aimFor(mission))
    : lostCommand(currentCommand);
  logSteering(box, cmd);
  if (cmd === null) {
    giveUp();
    return null;
  }

  currentCommand = cmd;
  commandText.textContent = cmd;
  setDetail(progressText(mission, target, cmd, searchSide()));

  // led: bright while going to it, flashing while looking, light blue once it's there
  // (water isn't done when it reaches the bottle, it still has to bring it over)
  if (target) {
    const there = cmd === "stop" && mission !== "water";
    setLed(there ? "dim" : "bright");
    // made it to the person: count it on the dashboard (a visit, or the water delivered)
    // and end the mission, no more looking
    if (there) {
      report(mission === "deliver" ? "delivered" : "arrived");
      const done = mission === "deliver" ? "here's your water!" : "here with you";
      startMission("idle");
      setDetail(done);
      return target;
    }
  } else if (searchSide()) {
    setLed("flash");
  }

  // the water is lined up with the gripper for a few frames in a row: grab it
  if (mission === "water") {
    // grab once its top reaches the arms (GRAB_TOP down the picture) a few frames in a row,
    // or if it was right at the arms and then dropped out of view (too close to see)
    const underCamera = !target && waterCloseness >= GRAB_TOP - GRAB_IF_LOST;
    if (box) waterCloseness = box[1] / video.videoHeight;
    const atArms = box && waterCloseness >= GRAB_TOP;
    linedUpFrames = atArms ? linedUpFrames + 1 : 0;
    if (linedUpFrames >= GRAB_FRAMES || underCamera) {
      grabBottle();
      return target;
    }
  }

  // back camera: the target is behind the robot, so back up toward it
  // (left / right stay the same, turning left swings the back to the right side of the picture)
  const sent = maybeSend(swapTurn(drivesBackward(mission) ? cmd.replace("forward", "back") : cmd));

  // count the turns while looking, one full spin and it gives up
  if (sent && !target) {
    countSearchTurn();
  }
  return target;
}

function countFrame() {
  frameCount++;
  const now = performance.now();
  if (now - fpsTime >= 1000) {
    fpsText.textContent = frameCount;
    frameCount = 0;
    fpsTime = now;
  }
}


// ---------- camera ----------

async function turnOnCamera() {
  try {
    await startCamera(video, facingMode);
    cameraOn = true;
    cameraOff.hidden = true;
    flipBtn.hidden = false;
    flipLabel.textContent = facingMode === "user" ? "front" : "back";
    keepScreenOn();
    showMission();
    // a new loop, the old one (if any) sees the new id and stops
    const id = ++loopId;
    requestAnimationFrame(() => detectLoop(id));
  } catch (e) {
    cameraOn = false;
    cameraOff.hidden = false;
    flipBtn.hidden = true;
    modelStatus.textContent = `camera error: ${e.message} (needs https and camera permission)`;
  }
}

// switch to the front ("user") or back ("environment") camera
async function useCamera(facing) {
  if (facing === facingMode) return;
  facingMode = facing;
  switching = true;
  if (cameraOn) await turnOnCamera();
  resetTracker();
  switching = false;
}

// starts with the camera the mission needs (front if there's no mission)
cameraBtn.addEventListener("click", () => {
  facingMode = cameraFor(mission) || facingMode;
  turnOnCamera();
});

flipBtn.addEventListener("click", () => {
  useCamera(facingMode === "user" ? "environment" : "user");
});


// ---------- drive pad ----------

// called on press and while held, the hand takes over from any mission
// a renew is skipped while the last call is still going
function holdArrow(cmd) {
  if (noToken()) return;
  if (mission !== "idle") startMission("idle");
  if (sending) return;
  send(`${cmd} hold`);
}

// let go, stop right away
function releaseArrow() {
  if (hasToken()) send("stop");
}

setupPad(document.getElementById("pad"), holdArrow, releaseArrow);

// stop button in the middle of the pad
document.querySelectorAll("[data-cmd]").forEach((button) => {
  button.addEventListener("click", () => {
    if (noToken()) return;
    send(button.dataset.cmd);
  });
});


// ---------- gripper ----------

// one call per tap
async function moveGripper(cmd) {
  if (noToken()) return;
  try {
    await sendServo(cmd);
    setLinkStatus(`gripper: ${cmd}`, "ok");
  } catch (e) {
    setLinkStatus(e.message, "error");
  }
}

// heart rate: only measures when this is pressed (the sensor "finds" beats in noise otherwise)
document.getElementById("measure-btn").addEventListener("click", async () => {
  if (noToken()) return;
  try {
    await sendMeasure();
    setLinkStatus("measuring heart rate", "ok");
  } catch (e) {
    setLinkStatus(e.message, "error");
  }
});

setupServoButtons(document.getElementById("servos"), moveGripper);
setupServoButtons(document.getElementById("servo-debug"), moveGripper);


// ---------- keep the screen awake while the camera is on ----------

async function keepScreenOn() {
  try {
    if ("wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch (e) {
    // not supported, set auto-lock to never instead
  }
}

// ios drops the wake lock when you leave the page, get it back
document.addEventListener("visibilitychange", () => {
  if (cameraOn && document.visibilityState === "visible") {
    keepScreenOn();
  }
});


// ---------- start ----------

async function init() {
  showMission();
  if (hasToken()) {
    startStatus(onStatus, onStatusError);
  } else {
    noToken();
  }

  try {
    await loadModel();
    modelReady = true;
    modelStatus.textContent = "model ready";
  } catch (e) {
    modelStatus.textContent = `model failed to load: ${e.message}`;
  }
}

init();
