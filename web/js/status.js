// reads the robot's "status" variable every STATUS_POLL_MS while the page is on screen
// onStatus(status) gets each reading, onError(error) runs when the robot can't be reached
import { STATUS_POLL_MS } from "./config.js";
import { getStatus } from "./particle.js";

export function startStatus(onStatus, onError) {
  // an offline robot can take a while to time out, don't pile up reads
  let reading = false;

  async function read() {
    if (reading || document.visibilityState !== "visible") return;
    reading = true;
    try {
      onStatus(await getStatus());
    } catch (e) {
      onError(e);
    } finally {
      reading = false;
    }
  }

  read();
  setInterval(read, STATUS_POLL_MS);
}
