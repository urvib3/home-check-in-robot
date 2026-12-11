#pragma once

#include "Particle.h"

// heart rate reading
// pulse sensor on A0, read with the course's pulse sensor library (pulsesensoramped_p2)
// a reading only happens after startMeasuring() (the page's Measure button)
// once it's steady: plays a couple of notes at the heart's tempo
// (going up if it's in range, clashing and going down if it's out of range)
// and sends heart_rate, heart_status (and an alert if out of range) to the dashboard
// if it isn't steady after MEASURE_TIMEOUT, uses the average of the beats it got ("rough")

void setupPulse();

// call every loop, runs the library's beat callbacks
void updatePulse();

// start a reading, forgets any beats from before
void startMeasuring();

// call every loop, after updatePulse(): plays the tune and sends the reading once it's steady
void updateCheckin();

// pulse reading for the page (part of the "status" cloud variable), ex:
// {"measuring":true,"result":"","last":72,"beats":5,"need":8,"raw":2100,"amp":600}
// measuring = a reading is going, result = how the last one ended:
// "done" (steady), "rough" (time ran out, average of the beats it got), "timeout" (no beats), ""
// last = the last finished reading (0 = none yet), beats of need collected so far
// raw, amp = the sensor reading and how much the filtered signal swings (for the debug line)
String pulseJson();
