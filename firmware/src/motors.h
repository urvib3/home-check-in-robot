#pragma once

#include "Particle.h"

// the two drive motors on the tb6612 (A = left, B = right)

// set up the motor driver pins and make sure both wheels are stopped
void setupMotors();

// each wheel: -255 to 255 (negative = reverse, 0 = stop)
void setMotors(int leftSpeed, int rightSpeed);

// speed is 0-255
void driveForward(int speed);
void driveReverse(int speed);

// turns spin in place, one wheel forward and one back
void turnLeft(int speed);
void turnRight(int speed);

void stopMotors();
