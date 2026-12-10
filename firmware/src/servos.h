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
// "left open", "left close", "right open", "rig