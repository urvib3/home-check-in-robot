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

// lite model is the fastest and smallest one, good enough for people and bottles on a phone
// (mobilenet_v2 is more accurate but too big: it never finished loading on the page)
export async function loadModel() {
  model = await cocoSsd.load({ base: "lite_mobilenet_v2" });
}

// everything the model sees, up to 20 things, down to 30% sure
// (pick() below filters each kind with its own score)
// each one has class, score and bbox = [x, y, width, height] in video pixels
export async function detectObjects(video) {
  return model.detect(video, 20, 0.3);
}

// ---------- red cup by color ----------
// the model can't see a red cup up close (it sees nothing at all at the gripper),
// but a red cup is easy to find by color, works at any distance and is fast

const colorCanvas = document.createElement("canvas");
const colorContext = colorCanvas.getContext("2d", { willReadFrequently: true });

// a small copy of the frame: the bounding box of strongly red pixels, as a "cup" detection
// bottom: skip the picture from here down (0.65 = bottom 35%), the robot's own red wires are there
// minShare: how much of the picture has to be red to count (0.015 = 1.5%)
// returns null if there isn't a big enough red patch
export function findRedCup(video, bottom, minShare) {
  const frameW = video.videoWidth || video.width;
  const frameH = video.videoHeight || video.height;
  const w = 64;
  const h = Math.round((w * frameH) / frameW);
  colorCanvas.width = w;
  colorCanvas.height = h;
  colorContext.drawImage(video, 0, 0, w, h);
  const pixels = colorContext.getImageData(0, 0, w, h).data;

  // red: much more red than green or blue (the wood floor is orange, not this red)
  const red = new Uint8Array(w * h);
  const cols = new Array(w).fill(0);
  let count = 0;
  const maxY = Math.floor(h * bottom);
  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      if (r > 90 && r > 2.2 * g && r > 2.2 * b) {
        red[y * w + x] = 1;
        cols[x]++;
        count++;
      }
    }
  }
  if (count < minShare * w * h) return null;

  // only the biggest red patch: start at the reddest column and spread out while the
  // next columns are still red (2+ red pixels), so something else red in the picture
  // doesn't stretch the box toward it; then the same for rows, inside those columns
  const [x0, x1] = spread(cols, cols.indexOf(Math.max(...cols)));
  const rows = new Array(h).fill(0);
  for (let y = 0; y < maxY; y++) {
    for (let x = x0; x <= x1; x++) rows[y] += red[y * w + x];
  }
  const [y0, y1] = spread(rows, rows.indexOf(Math.max(...rows)));
  const sx = frameW / w;
  const sy = frameH / h;
  return { class: "cup", score: 0.99, bbox: [x0 * sx, y0 * sy, (x1 - x0 + 1) * sx, (y1 - y0 + 1) * sy] };
}

// from index start, go left and right while the counts stay at 2 or more: [first, last]
function spread(counts, start) {
  let first = start;
  let last = start;
  while (first > 0 && counts[first - 1] >= 2) first--;
  while (last < counts.length - 1 && counts[last + 1] >= 2) last++;
  return [first, last];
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
