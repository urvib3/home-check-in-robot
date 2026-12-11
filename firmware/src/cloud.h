#pragma once

#include "Particle.h"

// everything the page and the dashboard talk to, through the particle cloud
//
// cloud functions (each returns 1 if it worked, -1 for an unknown command):
//   "drive"   forward / back / left / right / stop, + " hold" or " slow", + ms (ex: "left slow 150")
//   "servo"   open / close, "left open" etc, or "left 40" to go to an angle
//   "mission" person / water / deliver / idle, the phone on the robot reads it and drives
//   "led"     dim / flash / bright, the phone on the robot sets it as it finds its target
//   "report"  arrived / delivered / failed, the phone on the robot says how a mission went
//             (counted for the dashboard), or reset to zero the counts
//   "measure" start a heart rate reading (the page's Measure button)
//
// cloud variable "status": everything the page shows in one read, ex:
//   {"mission":"idle","pulse":{"bpm":72,"steady":true,...}}
//
// dashboard: a "dashboard" event with json data, ex: {"heart_rate":72,"heart_status":"normal"}
// a particle webhook (dashboard/initialstate-webhook.json) forwards it to initial state
// counts (saved so they survive a reboot) go out together whenever one changes:
//   {"checkins":12,"visits":5,"water_grabbed":3,"missions_failed":2,"find_rate":80}
//   find_rate = % of finished missions where it found the person / water

// register the functions and the variable, call first in setup()
void setupCloud();

// call every loop, sends the mission to the dashboard whenever it changes
void updateCloud();

// send json to the dashboard, ex: sendToDashboard("{\"heart_rate\":72}")
void sendToDashboard(String json);

// one more steady heart rate reading
void countCheckin();
