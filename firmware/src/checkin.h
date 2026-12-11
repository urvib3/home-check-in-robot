#pragma once

#include "Particle.h"

// heart rate check-in: ties the pulse sensor to the speaker and the cloud
// once the reading is steady plays a couple of notes at the heart's tempo:
// going up if it's in range, clashing and going down if it's out of range
// sends heart_rate (and an alert if out of range) to the dashboard once per reading

// call every loop, after updatePulse()
void updateCheckin();

// pulse reading for the phone page (the "pulse" cloud variable), ex:
// {"bpm":72,"steady":true,"ok":true,"last":72,"raw":2100,"amp":600,"beats":8}
// bpm = live reading (0 = no finger), last = the last steady reading (0 = none yet)
// raw, amp, beats = the sensor reading, how much it swings, and beats counted (for debugging)
String pulseJson();
