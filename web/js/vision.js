// what the robot sees: the phone camera, coco-ssd detection, and the boxes drawn on top
// (coco-ssd is loaded as a global script in index.html, no api key needed)


// ---------- camera: "user" = front (selfie) camera, "environment" = back camera ----------

let stream = null;

// start the camera and wait until the video has a size
export async function startCamera(video, facingMode) {
  stopCamera(video);
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
    audio: false,
  });

  const ready = new Promise((resolve) => {
    video.onloadedmetadata = resolve;
  });
  video.srcObject = stream;
  await ready;
  await video.play();
}

export function stopCamera(video) {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
  video.srcObject = null;
}


// ---------- detection ----------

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


// ---------- boxes over the video ----------

export function drawDetections(canvas, video, things, target) {
  // canvas uses the same pixels as the video so the boxes line up
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // center line so you can see when the target counts as centered
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();

  for (const thing of things) {
    const [x, y, w, h] = thing.bbox;
    const isTarget = thing === target;

    // gold box for what we're going to, white for everything else
    ctx.strokeStyle = isTarget ? "#ffcc00" : "#ffffff";
    ctx.lineWidth = isTarget ? 5 : 2;
    ctx.strokeRect(x, y, w, h);

    // bottles and cups both show as "water"
    const name = thing.class === "person" ? "person" : "water";
    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = "bold 18px -apple-system, sans-serif";
    ctx.fillText(`${name} ${Math.round(thing.score * 100)}%`, x + 4, Math.max(y - 6, 18));
  }
}
