// talks to the photon 2 through the particle cloud
// device id is below, the token is built in when the site is deployed (token.js)
import { BUILT_IN_TOKEN } from "./token.js";
import { STATUS_POLL_MS } from "./config.js";

// the robot's photon 2
const DEVICE_ID = "0a10aced202194944a0afd10";

// false until the PARTICLE_TOKEN repo secret is set and the site is redeployed
export function hasToken() {
  return BUILT_IN_TOKEN !== "";
}

// call a Particle.function on the device, returns its int return value
async function callFunction(name, arg) {
  const url = `https://api.particle.io/v1/devices/${DEVICE_ID}/${name}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${BUILT_IN_TOKEN}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ arg }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error_description || data.error || `HTTP ${response.status}`);
  }
  if (data.return_value === -1) {
    throw new Error(`robot didn't understand "${arg}"`);
  }
  return data.return_value;
}

// read a Particle.variable from the device
async function getVariable(name) {
  const url = `https://api.particle.io/v1/devices/${DEVICE_ID}/${name}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${BUILT_IN_TOKEN}` },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error_description || data.error || `HTTP ${response.status}`);
  }
  return data.result;
}

// everything in one read, ex:
// { mission: "idle", pulse: { bpm: 72, steady: true, ok: true, last: 72, ... } }
export async function getStatus() {
  return JSON.parse(await getVariable("status"));
}

// forward, back, left, right or stop
// add " hold" for the arrow pad
export function sendDrive(cmd) {
  return callFunction("drive", cmd);
}

// gripper: "open" / "close" for both arms, "left open" etc for one, or "left 40"
export function sendServo(cmd) {
  return callFunction("servo", cmd);
}

// start a heart rate reading, the robot beeps when it's done
export function sendMeasure() {
  return callFunction("measure", "start");
}

// status led: "dim" (light blue), "flash" (looking) or "bright" (going to it)
export function sendLed(mode) {
  return callFunction("led", mode);
}

// how a mission went, counted for the dashboard: "arrived", "delivered" or "failed"
export function sendReport(what) {
  return callFunction("report", what);
}

// mission: "person", "water", "deliver" or "idle"
export function sendMission(mission) {
  return callFunction("mission", mission);
}

// reads the robot's status every STATUS_POLL_MS while the page is on screen
// onStatus(status) gets each reading, onError(error) runs when the robot can't be reached
export function startStatus(onStatus, onError) {
  // an offline robot can take a while to time out, don't pile up reads
  let reading = false;

  async function read() {
    if (reading || document.visibilityState !== "visible") return;
    reading = true;
    try {
      onStatus(await getStatus());
    } catch (e) {
      onError(e);
    } finally {
      reading = false;
    }
  }

  read();
  setInterval(read, STATUS_POLL_MS);
}
