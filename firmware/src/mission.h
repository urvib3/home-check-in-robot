#pragma once

#include "Particle.h"

// what the robot is doing, set from the page (laptop or phone)
// the robot only remembers it, the phone on the robot reads it and does the driving
// "idle"    = nothing
// "person"  = find a person and go to them
// "water"   = find a water bottle and grab it
// "deliver" = holding the bottle, find a person and bring it to them

// set the mission, returns 1 if it worked, -1 for an unknown mission
int missionCommand(String cmd);

// the mission now ("idle" if none)
String getMission();
