#pragma once

#include "Particle.h"

// status led: the blue leg of the rgb led
// "dim"    = light blue, the default (nothing going on, or a mission is done)
// "flash"  = looking for a person or water
// "bright" = found it and going to it

// set up the pin and start dim
void setupLed();

// set the led: "dim", "flash" or "bright"
// returns 1 if it worked, -1 for an unknown mode
int ledCommand(String mode);

// call every loop, blinks the led while it's flashing
void updateLed();
