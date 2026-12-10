// settings for detection, steering and missions, tune these while testing

// ignore people the model isn't sure about (0 to 1)
export const MIN_SCORE = 0.5;

// what counts as water, and bottles are harder for the model so accept less sure ones
export const WATER_CLASSES = ["bottle", "cup"];
export const WATER_MIN_SCORE = 0.35;

// something counts as centered if its middle is within this much of the
// center of the frame (0.15 = 15% of the frame width either way)
export const CENTER_TOLERANCE = 0.15;

// close enough to stop when the box is this tall compared to the frame
// person: 60% of the frame height, bottle: close enough for the gripper to grab
// (tune BOTTLE_CLOSE with the phone mounted on the robot)
export const PERSON_CLOSE = 0.6;
export const BOTTLE_CLOSE = 0.45;

// wait for the gripper to close before going to find a person
export const GRAB_WAIT_MS = 800;

// time between commands sent to the robot
// cloud calls take about 0.5 s, so this gives move -> wait -> look again
export const SEND_INTERVAL_MS = 700;

// how often a held arrow re-sends its move
// the robot keeps a held move going for 1 s (HOLD_TIME in firmware),
// and a renew is skipped while the last call is still going
export const HOLD_RENEW_MS = 300;

// how often the page reads the robot's status (mission, heart rate, distance)
export const STATUS_POLL_MS = 1500;

// after a mission button, ignore the robot's old mission for this long
// (a read that started before the button could still come back with the old one)
export const MISSION_SETTLE_MS = 3000;

// frames in a row without the target before we go looking for it
// (one missed frame shouldn't change anything)
export const LOST_FRAMES = 5;

// same target if its middle moved less than this between frames
// (0.25 = a quarter of the frame width), anything farther counts as something else
export const MAX_JUMP = 0.25;

// target counts as moving sideways if its middle moves more than this in one frame
export const MOVE_THRESHOLD = 0.02;

// how long to turn looking for the target before giving up on the mission
export const SEARCH_TIME_MS = 10000;

// heart rate colors: green in range, yellow within HEART_WARN of it, red past that
// (same range as HEART_RATE_LOW / HIGH in the firmware)
export const HEART_LOW = 50;
export const HEART_HIGH = 110;
export const HEART_WARN = 10;
