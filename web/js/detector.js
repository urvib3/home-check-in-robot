// object detection with coco-ssd (loaded as a global script in index.html)

let model = null;

// lite model is the fastest one, good enough for people and bottles on a phone
export async function loadModel() {
  model = await cocoSsd.load({ base: "lite_mobilenet_v2" });
}

// everything the model sees, up to 20 things, down to 30% sure
// (pick() below filters each kind with its own score)
// each one has class, score and bbox = [x, y, width, height] in video pixels
export async function detectObjects(video) {
  return model.detect(video, 20, 0.3);
}

// only these classes, and only the ones the model is sure enough about
export function pick(objects, classes, minScore) {
  return objects.filter((o) => classes.includes(o.class) && o.score >= minScore);
}
