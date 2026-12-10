// heart rate section: reads the pulse from the robot every PULSE_POLL_MS and shows it
import { PULSE_POLL_MS } from "./config.js";
import { getPulse } from "./particle.js";

const bpmText = document.getElementById("bpm");
const statusText = document.getElementById("pulse-status");
const lastText = document.getElementById("pulse-last");
const rawText = document.getElementById("pulse-raw");

// one reading, only while the page is on screen so it doesn't use up cloud calls
async function readPulse() {
  if (document.visibilityState !== "visible") return;
  try {
    showPulse(await getPulse());
  } catch (e) {
    statusText.textContent = `can't read the pulse: ${e.message}`;
    statusText.className = "error";
  }
}

// bpm = live reading (0 = no finger), last = last steady reading
// the number only shows once the reading is steady, before that it could be noise
function showPulse(pulse) {
  bpmText.textContent = pulse.steady ? pulse.bpm : "--";
  lastText.textContent = pulse.last > 0 ? `${pulse.last} BPM` : "--";
  // raw reading (0-4095), how much it swings, and beats counted, for checking the wiring
  rawText.textContent = `reading ${pulse.raw}, swing ${pulse.amp}, beats ${pulse.beats}`;

  if (pulse.bpm === 0) {
    statusText.textContent = "no finger on the sensor";
    statusText.className = "muted";
  } else if (!pulse.steady) {
    statusText.textContent = "measuring, keep your finger still...";
    statusText.className = "muted";
  } else if (pulse.ok) {
    statusText.textContent = "steady, normal range";
    statusText.className = "ok";
  } else {
    statusText.textContent = "steady, out of range!";
    statusText.className = "error";
  }
}

export function startHeartRate() {
  readPulse();
  setInterval(readPulse, PULSE_POLL_MS);
}
