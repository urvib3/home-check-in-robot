// main page: camera -> find person -> pick command -> send to the robot
import { SEND_INTERVAL_MS, EVENT_INTERVAL_MS, LOST_FRAMES } from "./config.js";
import { startCamera } from "./camera.js";
import { loadModel, detectPeople } from "./detector.js";
import { pickTarget, chooseCommand } from "./steering.js";
import { drawDetections } from "./overlay.js";
import { loadSettings, saveSettings, clearSettings, hasSettings, sendDrive, publishEvent } from "./particle.js";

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
let missedFrames = 0;

// sending state, only one cloud call at a time
let sending = false;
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

async function send(cmd) {
  sending = true;
  lastSendTime = performance.now();
  try {
    // no robot mode: publish an event instead of calling the device
    if (settings.noRobot) {
      await publishEvent(settings, "robot_drive", cmd);
    } else {
      await sendDrive(settings, cmd);
    }
    lastSentCommand = cmd;
    sentCount++;
    const where = settings.noRobot ? "published event" : "sent";
    setLinkStatus(`${where} ${cmd} (#${sentCount})`, "ok");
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
    const target = pickTarget(people);

    // a few missed frames in a row before we give up on the person
    if (target) {
      missedFrames = 0;
      currentCommand = chooseCommand(target, video.videoWidth, video.videoHeight);
    } else {
      missedFrames++;
      if (missedFrames >= LOST_FRAMES) {
        currentCommand = "stop";
      }
    }

    drawDetections(overlay, video, people, target);
    commandText.textContent = currentCommand;
    personStatus.textContent = target ? `found (${people.length} in view)` : "no one in view";

    if (driving) {
      maybeSend(currentCommand);
    }
    countFrame();
  }

  requestAnimationFrame(() => detectLoop(id));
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
  if (!driving && !hasSettings(settings)) {
    document.getElementById("settings").open = true;
    settingsStatus.textContent = "add your token (and device id, or tick No robot) first";
    return;
  }

  driving = !driving;
  updateDriveButton();

  if (driving) {
    lastSentCommand = null;
    keepScreenOn();
  } else {
    // stop the robot right away when we stop driving
    setLinkStatus("stopping...", "");
    await send("stop");
    setLinkStatus("not sending", "");
  }
});

// test buttons send one command, no camera needed
document.querySelectorAll("[data-cmd]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!hasSettings(settings)) {
      document.getElementById("settings").open = true;
      settingsStatus.textContent = "add your token (and device id, or tick No robot) first";
      return;
    }
    send(button.dataset.cmd);
  });
});


// ---------- settings ----------

// one-tap setup link: page.html#token=...&device=...&norobot=1
// the part after # never gets sent to the server, we save it and clear it from the address bar
function loadSettingsFromLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has("token")) return;

  settings = {
    deviceId: params.get("device") || settings.deviceId,
    token: params.get("token"),
    noRobot: params.get("norobot") === "1",
  };
  saveSettings(settings);
  history.replaceState(null, "", location.pathname);
  settingsStatus.textContent = "settings saved from the setup link";
}

loadSettingsFromLink();
deviceIdInput.value = settings.deviceId;
tokenInput.value = settings.token;
noRobotInput.checked = settings.noRobot === true;

document.getElementById("save-btn").addEventListener("click", () => {
  settings = {
    deviceId: deviceIdInput.value.trim(),
    token: tokenInput.value.trim(),
    noRobot: noRobotInput.checked,
  };
  settingsStatus.textContent = saveSettings(settings)
    ? "saved on this phone"
    : "couldn't save (private browsing?), works until you close the page";
});

document.getElementById("clear-btn").addEventListener("click", () => {
  clearSettings();
  settings = { deviceId: "", token: "", noRobot: false };
  deviceIdInput.value = "";
  tokenInput.value = "";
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
