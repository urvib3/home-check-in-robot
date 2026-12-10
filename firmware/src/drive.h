#pragma once

#include "Particle.h"

// motors on the shadow chassis, controlled by short timed moves

// set up the motor driver pins and make sure the robot is stopped
void setupDrive();

// start a move: "forward", "back", "left", "right" or "stop"
// add " hold" (ex: "left hold") for a longer move from the arrow pad
// returns 1 if it worked, -1 for an unknown command
int driveCommand(String cmd);

// call every loop, stops the motors once the current move is over
void updateDrive();

// the move that is running now ("stop" if none)
String getCurrentMove();
