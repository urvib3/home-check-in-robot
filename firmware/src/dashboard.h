#pragma once

#include "Particle.h"

// sends data to the dashboard (initial state) through the particle cloud
// every value goes out as a "dashboard" event with json data, ex: {"heart_rate":72}
// a particle webhook (dashboard/initialstate-webhook.json) forwards it to initial state

// one number, ex: sendToDashboard("heart_rate", 72)
void sendToDashboard(String key, int value);

// one piece of text, ex: sendToDashboard("mission", "water")
void sendToDashboard(String key, String value);

// call every loop, sends the mission whenever it changes
void updateDashboard();
