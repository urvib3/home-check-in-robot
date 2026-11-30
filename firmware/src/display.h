#pragma once

#include "Particle.h"

// micro oled, used to show what the robot is doing

void setupDisplay();

// show the last command from the phone and how many have come in
void showCommand(String cmd, int count);
