// main page: camera -> find person -> pick command -> send to the robot
import { SEND_INTERVAL_MS, EVENT_INTERVAL_MS } from "./config.js";
import { startCamera } from "./camera.js";
import { loadModel, detectPeople } from "./detector.js";
import { chooseCommand } from "./steering.js";
import { followTarget, lostCommand, resetTracker, searchSide } from "./tracker.js";
import { drawDetections } from "./overlay.js";
import { setupPad } from "./pad.js";
import { setupServoButtons } from "./servos.js";
import { loadSettings, defaultSettings, saveSettings, clearSettings, hasSettings, sendDrive, sendServo, publishEvent, cleanToken, TOKEN_LENGTH } from "./particle.js";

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
const deviceIdInput = document.getElementById("device-id");
const tokenInput = document.getElementById("token");
const noRobotInput = document.getElementById("no-robot");
const settingsStatus = document.getElementById("settings-status");

let settings = loadSettings();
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
    // no robot mode: publish an event instead of calling the device
    let result = 1;
    if (settings.noRobot) {
      await publishEvent(settings, "robot_drive", cmd);
    } else {
      result = await sendDrive(settings, cmd);
    }
    lastSentCommand = cmd;
    sentCount++;

    // 0 = the robot's distance sensor says something is in the way
    if (result === 0) {
      setLinkStatus(`blocked, something in front (#${sentCount})`, "error");
    } else {
      const where = settings.noRobot ? "published event" : "sent";
      setLinkStatus(`${where} ${cmd} (#${sentCount})`, "ok");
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
// events are slower so we don't hit the particle rate limit
function maybeSend(cmd) {
  if (sending) return;
  if (cmd === "stop" && lastSentCommand === "stop") return;
  const interval = settings.noRobot ? EVENT_INTERVAL_MS : SEND_INTERVAL_MS;
  if (performance.now() - lastSendTime < interval) return;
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

// opens the settings if there's no token yet, true = can't send
function needSettings() {
  if (hasSettings(settings)) return false;
  document.getElementById("settings").open = true;
  settingsStatus.textContent = "add your access token first";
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
  if (!driving && needSettings()) return;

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
    if (needSettings()) return;
    send(button.dataset.cmd);
  });
});


// ---------- arrow pad ----------

// called on press and while held, the hand takes over from the camera
// a renew is skipped while the last call is still going
function holdArrow(cmd) {
  if (needSettings()) return;
  if (driving) {
    driving = false;
    updateDriveButton();
  }
  if (sending) return;
  // events are rate limited, renew slower in no robot mode
  if (settings.noRobot && performance.now() - lastSendTime < EVENT_INTERVAL_MS) return;
  send(`${cmd} hold`);
}

// let go, stop right away
function releaseArrow() {
  if (hasSettings(settings)) send("stop");
}

setupPad(document.getElementById("pad"), holdArrow, releaseArrow);


// ---------- servos ----------

// one call per tap, no robot mode publishes it as an event instead
async function moveServo(cmd) {
  if (needSettings()) return;
  try {
    if (settings.noRobot) {
      await publishEvent(settings, "robot_servo", cmd);
    } else {
      await sendServo(settings, cmd);
    }
    setLinkStatus(`servo: ${cmd}`, "ok");
  } catch (e) {
    setLinkStatus(e.message, "error");
  }
}

setupServoButtons(document.getElementById("servos"), moveServo);


// ---------- settings ----------

// one-tap setup link: page.html#token=...&device=...&norobot=1
// the part after # never gets sent to the server, we save it and clear it from the address bar
function loadSettingsFromLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has("token")) return;

  settings = {
    deviceId: params.get("device") || settings.deviceId,
    token: cleanToken(params.get("token")),
    noRobot: params.get("norobot") === "1",
  };
  saveSettings(settings);
  history.replaceState(null, "", location.pathname);
  settingsStatus.textContent = tokenMessage(settings.token, "settings saved from the setup link");
}

loadSettingsFromLink();
deviceIdInput.value = settings.deviceId;
tokenInput.value = settings.token;
noRobotInput.checked = settings.noRobot === true;

// warns if the token got cut off or has extra stuff in it
function tokenMessage(token, okText) {
  if (token.length !== TOKEN_LENGTH) {
    return `token should be ${TOKEN_LENGTH} characters but this one is ${token.length}, paste it again`;
  }
  return okText;
}

document.getElementById("save-btn").addEventListener("click", () => {
  settings = {
    deviceId: deviceIdInput.value.trim(),
    token: cleanToken(tokenInput.value),
    noRobot: noRobotInput.checked,
  };
  tokenInput.value = settings.token;
  const saved = saveSettings(settings)
    ? "saved on this phone"
    : "couldn't save (private browsing?), works until you close the page";
  settingsStatus.textContent = tokenMessage(settings.token, saved);
});

document.getElementById("clear-btn").addEventListener("click", () => {
  clearSettings();
  settings = defaultSettings();
  deviceIdInput.value = settings.deviceId;
  tokenInput.value = settings.token;
  noRobotInput.checked = false;
  settingsStatus.textContent = "cleared";
});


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
