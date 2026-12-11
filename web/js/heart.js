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

const measureButton = document.getElementById("measure-btn");

// pulse from the robot's status, ex: { measuring: true, result: "", last: 72, beats: 5, need: 8, raw, amp }
// a reading only happens after Measure is pressed, the number is the last finished reading
// (the sensor finds "beats" in noise with no finger on it, so live numbers are never shown)
export function showPulse(pulse) {
  // raw reading (0-4095), how much it swings, and beats counted, for checking the wiring
  rawText.textContent = `reading ${pulse.raw}, swing ${pulse.amp}, beats ${pulse.beats}`;

  const shown = pulse.measuring ? 0 : pulse.last;
  if (pulse.measuring) {
    const beats = Math.min(pulse.beats, pulse.need);
    statusText.textContent = `measuring: ${beats} of ${pulse.need} beats, keep your finger still`;
  } else if (pulse.result === "done") {
    statusText.textContent = `${heartWords(shown)}, you can lift your finger`;
  } else if (pulse.result === "rough") {
    statusText.textContent = `${heartWords(shown)} (rough, wasn't steady), you can lift your finger`;
  } else if (pulse.result === "timeout") {
    statusText.textContent = "no beats found, press Measure to try again";
  } else if (shown > 0) {
    statusText.textContent = `last reading, ${heartWords(shown)}`;
  } else {
    statusText.textContent = "press Measure, then rest a finger on the sensor";
  }
  measureButton.disabled = pulse.measuring;
  measureButton.textContent = pulse.measuring ? "Measuring..." : "Measure";

  bpmText.textContent = shown > 0 ? shown : "—";
  card.classList.remove("good", "warn", "bad", "beating");
  if (shown > 0) {
    card.classList.add(heartColor(shown));
  }
  // heart beats at the reading's speed right after a good reading
  if (shown > 0 && pulse.result === "done") {
    card.classList.add("beating");
    card.style.setProperty("--beat", `${60 / shown}s`);
  }
}
