#include "speaker.h"
#include "config.h"

// based on
// https://docs.particle.io/reference/device-os/api/input-output/pinsetfast/

// short pause between notes so they don't blur together
const unsigned long NOTE_GAP = 20;

// the melody that's playing and where we are in it
const int MAX_NOTES = 16;
Note melody[MAX_NOTES];
int melodyLength = 0;
int noteIndex = 0;
unsigned long lastNoteTime = 0;
unsigned long waitTime = 0;

void setupSpeaker() {
    pinMode(PIN_SPEAKER, OUTPUT);
    digitalWrite(PIN_SPEAKER, LOW);
}

// square wave: pin high for half a period, low for the other half, until time is up
void beep(int frequency, int duration) {
    if (frequency <= 0) {
        return;
    }
    unsigned long halfPeriod = 500000UL / frequency;
    unsigned long start = millis();
    while (millis() - start < (unsigned long)duration) {
        pinSetFast(PIN_SPEAKER);
        delayMicroseconds(halfPeriod);
        pinResetFast(PIN_SPEAKER);
        delayMicroseconds(halfPeriod);
    }
}

void playMelody(const Note* notes, int count) {
    melodyLength = min(count, MAX_NOTES);
    for (int i = 0; i < melodyLength; i++) {
        melody[i] = notes[i];
    }
    noteIndex = 0;
    waitTime = 0;
}

bool speakerBusy() {
    return noteIndex < melodyLength;
}

void updateSpeaker() {
    if (!speakerBusy() || millis() - lastNoteTime < waitTime) {
        return;
    }
    Note note = melody[noteIndex];
    noteIndex++;

    // a note plays now (blocks for its length), a rest just waits
    beep(note.frequency, note.duration);
    lastNoteTime = millis();
    waitTime = note.frequency > 0 ? NOTE_GAP : note.duration;
}
