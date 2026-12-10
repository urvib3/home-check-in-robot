#include "checkin.h"
#include "config.h"
#include "pulse.h"
#include "speaker.h"

// true after the tune played for this reading, resets when the finger comes off
bool readingDone = false;

bool heartRateOk(int bpm) {
    return bpm >= HEART_RATE_LOW && bpm <= HEART_RATE_HIGH;
}

// both tunes move at the heart's tempo: one note every half beat
void playResult(int bpm) {
    int note = constrain(60000 / bpm / 2, 100, 400);

    if (heartRateOk(bpm)) {
        // happy: bounce up the chord and land on the top note
        Note happy[] = {
            {NOTE_C6, note}, {NOTE_E6, note}, {NOTE_G6, note}, {NOTE_C7, note},
            {0, note}, {NOTE_G6, note / 2}, {NOTE_C7, note},
        };
        playMelody(happy, 7);
    } else {
        // alarm: siren between two notes that clash
        Note alarm[] = {
            {NOTE_C7, note}, {NOTE_FS6, note}, {NOTE_C7, note}, {NOTE_FS6, note},
            {NOTE_C7, note}, {NOTE_FS6, note}, {NOTE_C7, note}, {NOTE_FS6, note},
        };
        playMelody(alarm, 8);
    }
}

void updateCheckin() {
    // soft tick on every heartbeat, like a heart monitor
    if (beatDetected() && !speakerBusy()) {
        beep(TICK_FREQUENCY, TICK_LENGTH);
    }

    // finger came off, get ready for the next reading
    if (getBpm() == 0) {
        readingDone = false;
        return;
    }

    // steady reading: play the tune and send it to the cloud, once
    if (!readingDone && pulseStable()) {
        readingDone = true;
        int bpm = getBpm();
        playResult(bpm);

        Particle.publish("heart_rate", String(bpm));
        if (!heartRateOk(bpm)) {
            Particle.publish("alert", "heart rate " + String(bpm));
        }
        Serial.println("heart rate: " + String(bpm));
    }
}
