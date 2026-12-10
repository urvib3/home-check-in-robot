// main page: camera -> find person -> pick command -> send to the robot
import { SEND_INTERVAL_MS } from "./config.js";
import { startCamera } from "./camera.js";
import { loadModel, detectPeople } from "./detector.js";
import { chooseCommand } from "./steering.js";
import { followTarget, lostCommand, resetTracker, searchSide } from "./tracker.js";
import { drawDetections } from "./overlay.js";
import { setupPad } from "./pad.js";
import { setupServoButtons } from "./servos.js";
import { startHeartRate } from "./heart.js";
import { hasToken, sendDrive, sendServo } from "./particle.js";

const video = document.getElementById("video");
const overlay = document.getElementById("overlay");
const commandText = document.getElementById("command");
const modelStatus = document.getElementById("model-status");
const personStatus = document.getElementById("person-status");
const linkStatus = document.getElementById("link-status");
const fpsText = document.getElementById("fps");
const cameraBtn = document.getElementById("camera-btn");
const flipBtn = document.getElementById("flip-btn");
const driveBtn = document.getElementById("drive-btn");

let modelReady = false;
let cameraOn = false;
let facingMode = "environment";   // back camera, faces the same way as the robot
let driving = false;               // true = actually send commands to the robot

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


// ---------- status text ----------

function setLinkStatus(text, type) {
  linkStatus.textContent = text;
  linkStatus.className = type || "";
}

function updateDriveButton() {
  driveBtn.disabled = !(modelReady && cameraOn);
  driveBtn.textContent = driving ? "Stop driving" : "Start driving";
  driveBtn.classList.toggle("on", driving);
}


// ---------- sending to the robot ----------

// waits for the last call so commands land in order (a stop never beats a move)
function send(cmd) {
  lastCall = lastCall.then(() => sendNow(cmd));
  return lastCall;
}

async function sendNow(cmd) {
  sending = true;
  lastSendTime = performance.now();
  try {
    const result = await sendDrive(cmd);
    lastSentCommand = cmd;
    sentCount++;

    // 0 = the robot's distance sensor says something is in the way
    if (result === 0) {
      setLinkStatus(`blocked, something in front (#${sentCount})`, "error");
    } else {
      setLinkStatus(`sent ${cmd} (#${sentCount})`, "ok");
    }
  } catch (e) {
    // send again next time instead of thinking it worked
    lastSentCommand = null;
    setLinkStatus(e.message, "error");
  } finally {
    sending = false;
  }
}

// keep renewing moves every SEND_INTERVAL_MS, but only send "stop" once
function maybeSend(cmd) {
  if (sending) return;
  if (cmd === "stop" && lastSentCommand === "stop") return;
  if (performance.now() - lastSendTime < SEND_INTERVAL_MS) return;
  send(cmd);
}


// ---------- detection loop ----------

async function detectLoop(id) {
  if (!cameraOn || id !== loopId) return;

  if (modelReady && video.readyState >= 2) {
    const people = await detectPeople(video);
    const turning = currentCommand === "left" || currentCommand === "right";
    const target = followTarget(people, video.videoWidth, turning);

    // person in view: steer toward them, otherwise go look where they went
    currentCommand = target
      ? chooseCommand(target, video.videoWidth, video.videoHeight)
      : lostCommand(currentCommand);

    drawDetections(overlay, video, people, target);
    commandText.textContent = currentCommand;
    personStatus.textContent = statusText(target, people.length);

    if (driving) {
      maybeSend(currentCommand);
    }
    countFrame();
  }

  requestAnimationFrame(() => detectLoop(id));
}

function statusText(target, count) {
  if (target) return `following (${count} in view)`;
  if (searchSide()) return `lost, looking ${searchSide()}`;
  return "no one in view";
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


// ---------- buttons ----------

// no token built into the page yet, true = can't send
function noToken() {
  if (hasToken()) return false;
  setLinkStatus("no token, add the PARTICLE_TOKEN repo secret and redeploy", "error");
  return true;
}

async function turnOnCamera() {
  try {
    await startCamera(video, facingMode);
    cameraOn = true;
    cameraBtn.textContent = "Camera on";
    cameraBtn.disabled = true;
    flipBtn.disabled = false;
    updateDriveButton();
    const id = ++loopId;
    requestAnimationFrame(() => detectLoop(id));
  } catch (e) {
    modelStatus.textContent = `camera error: ${e.message} (needs https and camera permission)`;
  }
}

cameraBtn.addEventListener("click", turnOnCamera);

flipBtn.addEventListener("click", async () => {
  facingMode = facingMode === "environment" ? "user" : "environment";
  cameraOn = false;
  await turnOnCamera();
});

driveBtn.addEventListener("click", async () => {
  if (!driving && noToken()) return;

  driving = !driving;
  updateDriveButton();

  if (driving) {
    lastSentCommand = null;
    resetTracker();
    keepScreenOn();
  } else {
    // stop the robot right away when we stop driving
    setLinkStatus("stopping...", "");
    await send("stop");
    setLinkStatus("not sending", "");
  }
});

// stop button in the middle of the pad
document.querySelectorAll("[data-cmd]").forEach((button) => {
  button.addEventListener("click", () => {
    if (noToken()) return;
    send(button.dataset.cmd);
  });
});


// ---------- arrow pad ----------

// called on press and while held, the hand takes over from the camera
// a renew is skipped while the last call is still going
function holdArrow(cmd) {
  if (noToken()) return;
  if (driving) {
    driving = false;
    updateDriveButton();
  }
  if (sending) return;
  send(`${cmd} hold`);
}

// let go, stop right away
function releaseArrow() {
  if (hasToken()) send("stop");
}

setupPad(document.getElementById("pad"), holdArrow, releaseArrow);


// ---------- servos ----------

// one call per tap
async function moveServo(cmd) {
  if (noToken()) return;
  try {
    await sendServo(cmd);
    setLinkStatus(`gripper: ${cmd}`, "ok");
  } catch (e) {
    setLinkStatus(e.message, "error");
  }
}

setupServoButtons(document.getElementById("servos"), moveServo);
setupServoButtons(document.getElementById("servo-debug"), moveServo);


// ---------- heart rate ----------

if (hasToken()) {
  startHeartRate();
}


// ---------- keep the screen awake while driving ----------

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
  if (driving && document.visibilityState === "visible") {
    keepScreenOn();
  }
});


// ---------- start ----------

async function init() {
  updateDriveButton();
  try {
    await loadModel();
    modelReady = true;
    modelStatus.textContent = "model ready, start the camera";
    updateDriveButton();
  } catch (e) {
    modelStatus.textContent = `model failed to load: ${e.message}`;
  }
}

init();
