// object detection with coco-ssd (loaded as a global script in index.html)

let model = null;

// mobilenet_v2 is the most accurate coco-ssd model (lite_mobilenet_v2 is faster but misses
// far away people and small things like cups), the robot only looks about once a second anyway
export async function loadModel() {
  model = await cocoSsd.load({ base: "mobilenet_v2" });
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
