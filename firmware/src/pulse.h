#pragma once

#include "Particle.h"

// pulse sensor on A0, finds heartbeats in the signal and averages them into bpm
// (the common PulseSensor library doesn't support the photon 2, so this is done by hand)

void setupPulse();

// call every loop, takes a reading every PULSE_SAMPLE_INTERVAL
void updatePulse();

// true once right after each heartbeat, then false until the next one
bool beatDetected();

// average heart rate, 0 if there's no finger or not enough beats yet
int getBpm();

// true once PULSE_BEATS beats in a row are close to each other (reading can be trusted)
bool pulseStable();

// for debugging: the last raw reading (0-4095), how much the wave swings, and beats counted
int pulseSignal();
int pulseAmplitude();
int pulseBeatCount();
