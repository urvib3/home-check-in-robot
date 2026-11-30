// draws the detection boxes on the canvas over the video

export function drawDetections(canvas, video, people, target) {
  // canvas uses the same pixels as the video so the boxes line up
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // center lines so you can see when the person counts as centered
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();

  for (const person of people) {
    const [x, y, w, h] = person.bbox;
    const isTarget = person === target;

    // gold box for the person we're following, white for everyone else
    ctx.strokeStyle = isTarget ? "#ffcc00" : "#ffffff";
    ctx.lineWidth = isTarget ? 5 : 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = "bold 18px -apple-system, sans-serif";
    ctx.fillText(`person ${Math.round(person.score * 100)}%`, x + 4, Math.max(y - 6, 18));
  }
}
