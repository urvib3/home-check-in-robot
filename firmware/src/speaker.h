#pragma once

#include "Particle.h"

// mini speaker, the square wave is made in software instead of with tone()
// because tone() uses pwm, which would change the servos' and motors' pwm timer

// note frequencies (hz), the mini speaker is loudest around 2 khz
const int NOTE_C6 = 1047;
const int NOTE_E6 = 1319;
const int NOTE_FS6 = 1480;
const int NOTE_G6 = 1568;
const int NOTE_C7 = 2093;

// one note in a melody: frequency in hz (0 = rest) and how long in ms
struct Note {
    int frequency;
    int duration;
};

void setupSpeaker();

// play one beep right now, blocks for its length so keep it short
void beep(int frequency, int duration);

// start a melody (up to 16 notes), updateSpeaker() plays it one note at a time
void playMelody(const Note* notes, int count);

// true while a melody is playing
bool speakerBusy();

// call every loop, plays the next note when it's time
// a note blocks loop() for its length, so melodies are only played when the robot is stopped
void updateSpeaker();
