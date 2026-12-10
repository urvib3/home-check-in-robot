#pragma once

#include "Particle.h"

// hc-sr04 ultrasonic sensor on the front, so the robot stops before it hits something
// pings on a timer and times the echo with an interrupt, so it never blocks loop()

// set up the trig and echo pins
void setupObstacle();

// call every loop, sends a ping every PING_INTERVAL and reads the last echo
void updateObstacle();

// distance to the closest thing in front in cm, -1 if there's no reading
float getDistance();

// true if something is closer than STOP_DISTANCE
bool obstacleAhead();

// true if something is closer than limit (cm)
bool obstacleWithin(float limit);
