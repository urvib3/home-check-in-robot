#pragma once

#include "Particle.h"

// gripper: two servos, one per arm, the arms pinch together
// zero is the open position, the servos don't move at power on, only after the first command

void zeroGripper();
void openGripper();
void closeGripper();

// run a gripper command: "zero", "open" or "close"
// returns 1 if it worked, -1 for an unknown command
int servoCommand(String cmd);
