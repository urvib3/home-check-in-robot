#pragma once

#include "Particle.h"

// heart rate check-in: ties the pulse sensor to the speaker and the cloud
// ticks on every heartbeat, then once the reading is steady plays a tune at the heart's tempo:
// happy and bouncy in range, an alarm out of range
// publishes "heart_rate" (and "alert" if out of range) once per reading

// call every loop, after updatePulse()
void updateCheckin();
