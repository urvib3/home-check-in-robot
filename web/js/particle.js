// talks to the photon 2 through the particle cloud
// device id and token are typed in on the phone and saved in localStorage only

const STORAGE_KEY = "checkInRobotSettings";

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch (e) {
    // private browsing or blocked storage, just start empty
  }
  return { deviceId: "", token: "", noRobot: false };
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    // nothing saved
  }
}

// no robot mode only needs the token
export function hasSettings(settings) {
  return settings.token !== "" && (settings.noRobot || settings.deviceId !== "");
}

// call a Particle.function on the device, returns its int return value
async function callFunction(settings, name, arg) {
  const url = `https://api.particle.io/v1/devices/${encodeURIComponent(settings.deviceId)}/${name}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ arg }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error_description || data.error || `HTTP ${response.status}`);
  }
  if (data.return_value === -1) {
    throw new Error(`robot didn't understand "${arg}"`);
  }
  return data.return_value;
}

// forward, back, left, right or stop
export function sendDrive(settings, cmd) {
  return callFunction(settings, "drive", cmd);
}

// publish an event to the particle cloud, no device needed
// shows up in console.particle.io -> Events
export async function publishEvent(settings, name, data) {
  const response = await fetch("https://api.particle.io/v1/devices/events", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ name, data, private: "true" }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.ok === false) {
    throw new Error(result.error_description || result.error || `HTTP ${response.status}`);
  }
}
