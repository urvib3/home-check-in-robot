// heart rate card: big number colored green / yellow / red, and the heart beats at that speed
import { HEART_LOW, HEART_HIGH, HEART_WARN } from "./config.js";

const card = document.getElementById("heart");
const bpmText = document.getElementById("bpm");
const statusText = document.getElementById("pulse-status");
const rawText = document.getElementById("pulse-raw");

// "good" in range, "warn" just outside it, "bad" past that
function heartColor(bpm) {
  if (bpm >= HEART_LOW && bpm <= HEART_HIGH) return "good";
  if (bpm >= HEART_LOW - HEART_WARN && bpm <= HEART_HIGH + HEART_WARN) return "warn";
  return "bad";
}

function heartWords(bpm) {
  const color = heartColor(bpm);
  if (color === "good") return "normal";
  const side = bpm < HEART_LOW ? "low" : "high";
  return color === "warn" ? `a little ${side}` : `too ${side}!`;
}

// pulse from the robot's status, ex: { bpm: 72, steady: true, last: 72, raw, amp, beats }
// bpm = live reading (0 = no finger), last = the last steady reading (0 = none yet)
// the number only shows once the reading is steady, before that it could be noise
export function showPulse(pulse) {
  // raw reading (0-4095), how much it swings, and beats counted, for checking the wiring
  rawText.textContent = `reading ${pulse.raw}, swing ${pulse.amp}, beats ${pulse.beats}`;

  let shown = 0;
  if (pulse.steady) {
    shown = pulse.bpm;
    statusText.textContent = heartWords(shown);
  } else if (pulse.bpm > 0) {
    statusText.textContent = "measuring, keep your finger still...";
  } else if (pulse.last > 0) {
    shown = pulse.last;
    statusText.textContent = `last reading, ${heartWords(shown)}`;
  } else {
    statusText.textContent = "rest a finger on the sensor";
  }

  bpmText.textContent = shown > 0 ? shown : "—";
  card.classList.remove("good", "warn", "bad", "beating");
  if (shown > 0) {
    card.classList.add(heartColor(shown));
  }
  // heart only beats for a live steady reading, once per beat
  if (pulse.steady) {
    card.classList.add("beating");
    card.style.setProperty("--beat", `${60 / pulse.bpm}s`);
  }
}
