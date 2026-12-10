#pragma once

#include "Particle.h"

// the two drive motors on the tb6612 (A = left, B = right)

// set up the motor driver pins and make sure both wheels are stopped
void setupMotors();

// each wheel: -255 to 255 (negative = reverse, 0 = stop)
void setMotors(int leftSpeed, int rightSpeed);

void driveForward();
void driveReverse();

// turns spin in place, one wheel forward and one back
void turnLeft();
void turnRight();

void stopMotors();
