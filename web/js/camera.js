// phone camera, "environment" = back camera, "user" = front camera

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
