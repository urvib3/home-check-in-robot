#include "checkin.h"
#include "config.h"
#include "pulse.h"
#include "speaker.h"
#include "dashboard.h"

// true after the tune played for this reading, resets when the finger comes off
bool readingDone = false;

// the last steady reading, stays after the finger comes off
int lastSteadyBpm = 0;

bool heartRateOk(int bpm) {
    return bpm >= HEART_RATE_LOW && bpm <= HEART_RATE_HIGH;
}

// a couple of notes at the heart's tempo (one note every half beat)
void playResult(int bpm) {
    int note = constrain(60000 / bpm / 2, 150, 400);

    if (heartRateOk(bpm)) {
        // good: two notes going up, a happy "ding-ding"
        Note good[] = {{NOTE_G6, note}, {NOTE_C7, note * 2}};
        playMelody(good, 2);
    } else {
        // bad: two clashing notes going down, twice
        Note bad[] = {{NOTE_C7, note}, {NOTE_FS6, note}, {0, note}, {NOTE_C7, note}, {NOTE_FS6, note}};
        playMelody(bad, 5);
    }
}

void updateCheckin() {
    // finger came off, get ready for the next reading
    if (getBpm() == 0) {
        readingDone = false;
        return;
    }

    // steady reading: play the tune and send it to the dashboard, once
    if (!readingDone && pulseStable()) {
        readingDone = true;
        int bpm = getBpm();
        lastSteadyBpm = bpm;
        playResult(bpm);

        sendToDashboard("heart_rate", bpm);
        if (!heartRateOk(bpm)) {
            sendToDashboard("alert", "heart rate " + String(bpm) + " is out of range");
        }
        Serial.println("heart rate: " + String(bpm));
    }
}

String pulseJson() {
    int bpm = getBpm();
    String steady = pulseStable() ? "true" : "false";
    String ok = heartRateOk(bpm) ? "true" : "false";
    return "{\"bpm\":" + String(bpm) + ",\"steady\":" + steady + ",\"ok\":" + ok +
           ",\"last\":" + String(lastSteadyBpm) + ",\"raw\":" + String(pulseSignal()) +
           ",\"amp\":" + String(pulseAmplitude()) + ",\"beats\":" + String(pulseBeatCount()) + "}";
}
