// person detection with coco-ssd (loaded as a global script in index.html)
import { MIN_SCORE } from "./config.js";

let model = null;

// lite model is the fastest one, good enough for finding people on a phone
export async function loadModel() {
  model = await cocoSsd.load({ base: "lite_mobilenet_v2" });
}

// only the people the model is sure about
// each one has bbox = [x, y, width, height] in video pixels
export async function detectPeople(video) {
  const predictions = await model.detect(video);
  return predictions.filter((p) => p.class === "person" && p.score >= MIN_SCORE);
}
