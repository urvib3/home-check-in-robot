#pragma once

#include "Particle.h"

// gripper: two servos, one per arm, the arms pinch together
// each servo opens and closes on its own
// the servos don't move at power on, only after their first command

void openLeft();
void closeLeft();
void openRight();
void closeRight();

// run a gripper command: "open" or "close" for both arms,
// "left open", "left close", "right open", "right close" for one arm,
// or "left 40" / "right 120" to go straight to an angle (0-180)
// returns 1 if it worked, -1 for an unknown command
int servoCommand(String cmd);
