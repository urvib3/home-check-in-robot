#pragma once

#include "Particle.h"

// motors on the shadow chassis, controlled by short timed moves

// set up the motor driver pins and make sure the robot is stopped
void setupDrive();

// start a move: "forward", "back", "left", "right" or "stop"
// add " hold" (ex: "left hold") for a longer move from the arrow pad
// "forward near" goes up to GRAB_DISTANCE instead of STOP_DISTANCE (grabbing the bottle)
// returns 1 if it worked, 0 if forward is blocked by an obstacle, -1 for an unknown command
int driveCommand(String cmd);

// call every loop, stops the motors once the current move is over
// or when something gets too close while going forward
void updateDrive();

// stop the motors now
void stopDrive();

// the move that is running now ("stop" if none)
String getCurrentMove();
