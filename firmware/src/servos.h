#pragma once

#include "Particle.h"

// the two servos: snack claw and medicine door

// attach both servos and start them closed
void setupServos();

void openClaw();
void closeClaw();
void openDoor();
void closeDoor();

// run a servo command: "claw open", "claw close", "door open" or "door close"
// returns 1 if it worked, -1 for an unknown command
int servoCommand(String cmd);
