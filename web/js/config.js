// settings for detection, steering and missions, tune these while testing

// ignore people the model isn't sure about (0 to 1)
export const MIN_SCORE = 0.5;

// what counts as water: a bottle, a cup or a glass (the model sometimes calls a glass a "wine glass")
// they're small and harder for the model, so accept less sure ones
export const WATER_CLASSES = ["bottle", "cup", "wine glass"];
export const WATER_MIN_SCORE = 0.45;

// a red cup is also found by its color (the model can't see one up close)
// RED_BOTTOM: ignore the picture below this (the robot and its red wires fill the bottom of the back camera)
// RED_MIN_SHARE: how much of the picture has to be red (0.01 = 1%)
export const RED_BOTTOM = 0.72;
export const RED_MIN_SHARE = 0.01;

// something counts as centered if its middle is within this much of the
// center of the frame (0.25 = 25% of the frame width either way)
export const CENTER_TOLERANCE = 0.25;

// person is close enough when their box is this wide compared to the frame (0.5 = half)
// width, not height: from the floor a standing person fills the frame top to bottom
// from a couple of meters away, but their legs only get wide when they're close (~0.5 m)
export const PERSON_CLOSE_WIDTH = 0.5;


// where the middle of the gripper shows up in the back camera, same scale as the
// center offset (-0.5 = left edge, 0 = middle, 0.5 = right edge), tune if the phone sits off center
export const GRIPPER_CENTER = -0.15;   // the arms sit left of the middle in the back camera

// how centered the water has to be before grabbing (0.12 = 12% of the frame width either way)
export const WATER_TOLERANCE = 0.12;

// within this much of close enough (0.7 = 70% of the way), switch to slow, short moves
// so it lines up without overshooting
export const SLOW_ZONE = 0.7;

// each move is sized to how far off it is:
// a turn lasts TURN_MS_PER_OFFSET x how far off center (0.3 off = 150 ms), between MIN and MAX
// forward lasts FORWARD_MS x how far it still has to go (far = long, nearly there = short)
export const TURN_MS_PER_OFFSET = 500;
export const MIN_TURN_MS = 80;
export const MAX_TURN_MS = 300;
export const FORWARD_MS = 1000;
export const MIN_FORWARD_MS = 500;

// stop and look: after each move, wait for it to finish plus this long (ms) before steering
// again, so it never decides from a picture taken while it was still moving
export const SETTLE_MS = 600;

// how long the robot runs a move with no time on it (same as config.h)
export const DEFAULT_MOVE_MS = 700;
export const DEFAULT_TURN_MS = 200;
export const DEFAULT_SLOW_MOVE_MS = 300;
export const DEFAULT_SLOW_TURN_MS = 100;

// boxes jump around a bit from frame to frame, steer off a running average
// (0.5 = each new frame counts for half)
export const SMOOTHING = 0.5;

// grab only after the water is lined up this many frames in a row (one good frame could be luck)
export const GRAB_FRAMES = 2;

// the water's top was within this much of GRAB_TOP and then it dropped out of view:
// it's right under the camera, grab it
export const GRAB_IF_LOST = 0.03;

// water is judged by the top of its box (the bottom can be hidden behind the robot)
// things on the floor sit lower in the picture the closer they are:
// far away the top is near WATER_HORIZON, in the arms it's GRAB_TOP down the picture
// (red cup in the arms: top of the red part 38% down)
export const GRAB_TOP = 0.37;
export const WATER_HORIZON = 0.2;

// slow pushes back after lining up, so the bottle sits all the way between the arms
export const GRAB_NUDGES = 0;
export const GRAB_NUDGE_MS = 400;

// wait for the gripper to close before going to find a person
export const GRAB_WAIT_MS = 500;

// time between commands sent to the robot
// cloud calls take about 0.5 s, so this gives move -> wait -> look again
export const SEND_INTERVAL_MS = 700;

// how often a held arrow re-sends its move
// the robot keeps a held move going for 1 s (HOLD_TIME in firmware),
// and a renew is skipped while the last call is still going
export const HOLD_RENEW_MS = 300;

// how often the page reads the robot's status (mission, heart rate)
export const STATUS_POLL_MS = 1500;

// after a mission button, ignore the robot's old mission for this long
// (a read that started before the button could still come back with the old one)
export const MISSION_SETTLE_MS = 3000;

// frames in a row without the target before we go looking for it
// (one missed frame shouldn't change anything)
export const LOST_FRAMES = 10;

// same target if its middle moved less than this between frames
// (0.25 = a quarter of the frame width), anything farther counts as something else
export const MAX_JUMP = 0.25;

// target counts as moving sideways if its middle moves more than this in one frame
export const MOVE_THRESHOLD = 0.02;

// looking for the target: short turns, one full spin, then give up on the mission
// (each turn is TURN_TIME in the firmware, ~10 of them make a full circle, count yours and tune)
export const SEARCH_TURNS = 10;

// heart rate colors: green in range, yellow within HEART_WARN of it, red past that
// (same range as HEART_RATE_LOW / HIGH in the firmware)
export const HEART_LOW = 50;
export const HEART_HIGH = 110;
export const HEART_WARN = 10;
