#pragma once

#include "Particle.h"

// everything the page and the dashboard talk to, through the particle cloud
//
// cloud functions (each returns 1 if it worked, -1 for an unknown command):
//   "drive"   forward / back / left / right / stop, + " hold" or " slow" (0 = blocked by an obstacle)
//   "servo"   open / close, "left open" etc, or "left 40" to go to an angle
//   "mission" person / water / deliver / idle, the phone on the robot reads it and drives
//   "led"     dim / flash / bright, the phone on the robot sets it as it finds its target
//
// cloud variable "status": everything the page shows in one read, ex:
//   {"mission":"idle","dist":42.0,"pulse":{"bpm":72,"steady":true,...}}
//
// dashboard: a "dashboard" event with json data, ex: {"heart_rate":72}
// a particle webhook (dashboard/initialstate-webhook.json) forwards it to initial state

// register the functions and the variable, call first in setup()
void setupCloud();

// call every loop, sends the mission to the dashboard whenever it changes
void updateCloud();

// send one value to the dashboard, ex: sendToDashboard("heart_rate", 72)
void sendToDashboard(String key, int value);
void sendToDashboard(String key, String value);
