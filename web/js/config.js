// settings for detection and steering, tune these while testing

// ignore detections the model isn't sure about (0 to 1)
export const MIN_SCORE = 0.5;

// person counts as centered if their middle is within this much of the
// center of the frame (0.15 = 15% of the frame width either way)
export const CENTER_TOLERANCE = 0.15;

// person is close enough to stop when their box is this tall
// compared to the frame (0.6 = 60% of the frame height)
export const CLOSE_ENOUGH = 0.6;

// time between commands sent to the robot
// cloud calls take about 0.5 s, so this gives move -> wait -> look again
export const SEND_INTERVAL_MS = 700;

// "no robot" mode publishes events instead, slower so we stay under
// particle's rate limit (about 1 event per second)
export const EVENT_INTERVAL_MS = 1500;

// how often a held arrow re-sends its move
// the robot keeps a held move going for 1 s (HOLD_TIME in firmware),
// and a renew is skipped while the last call is still going
export const HOLD_RENEW_MS = 300;

// frames in a row with no person before we say "stop"
// (one missed frame shouldn't stop the robot)
export const LOST_FRAMES = 5;
