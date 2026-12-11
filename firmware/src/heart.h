#pragma once

#include "Particle.h"

// heart rate check-in
// pulse sensor on A0: finds heartbeats in the signal and averages them into bpm
// (the common PulseSensor library doesn't support the photon 2, so this is done by hand)
// once the reading is steady: plays a couple of notes at the heart's tempo
// (going up if it's in range, clashing and going down if it's out of range)
// and sends heart_rate (and an alert if out of range) to the dashboard

void setupPulse();

// call every loop, takes a reading every PULSE_SAMPLE_INTERVAL
void updatePulse();

// call every loop, after updatePulse(): plays the tune and sends the reading once it's steady
void updateCheckin();

// pulse reading for the page (part of the "status" cloud variable), ex:
// {"bpm":72,"steady":true,"ok":true,"last":72,"raw":2100,"amp":600,"beats":8}
// bpm = live reading (0 = no finger), last = the last steady reading (0 = none yet)
// raw, amp, beats = the sensor reading, how much it swings, and beats counted (for debugging)
String pulseJson();
