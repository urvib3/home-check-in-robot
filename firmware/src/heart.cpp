#include "heart.h"
#include "config.h"
#include "speaker.h"
#include "cloud.h"
#include <PulseSensorAmped.h>

// ---------- pulse sensor: finding heartbeats ----------

// the course's pulse sensor library (pulsesensoramped_p2 by Rob Parke), used like its
// examples/basic_hr.cpp: it reads the sensor every 2 ms on its own timer, filters the signal,
// finds the beats, and calls PulseSensorAmped_data() with the bpm after each one
PulseSensor PulseSensorAmped;

// the bpm after each of the last PULSE_BEATS beats, oldest gets replaced first
int recentBpm[PULSE_BEATS];
int bpmCount = 0;
int nextBpm = 0;

void setupPulse() {
    // bug workaround for the pulse sensor, has to come first
    // https://community.particle.io/t/pulse-sensor-amped-incompatible-with-os-5-3-0/64313/4?u=rob7
    analogRead(PIN_PULSE);
    PulseSensorAmped.attach(PIN_PULSE);
    PulseSensorAmped.start();
}

void updatePulse() {
    // runs the callbacks below
    PulseSensorAmped.process();
}

// after every beat: BPM = average of the last ten beats, IBI = time since the last beat (ms)
void PulseSensorAmped_data(int BPM, int IBI) {
    // can't be a real heart rate, it's noise
    if (BPM < PULSE_MIN_BPM || BPM > PULSE_MAX_BPM) {
        return;
    }
    recentBpm[nextBpm] = BPM;
    nextBpm = (nextBpm + 1) % PULSE_BEATS;
    if (bpmCount < PULSE_BEATS) {
        bpmCount++;
    }
}

// no beat for 2.5 s, the finger is off
void PulseSensorAmped_lost() {
    bpmCount = 0;
    nextBpm = 0;
}

// the latest bpm, 0 if there's no finger
int getBpm() {
    if (bpmCount == 0) {
        return 0;
    }
    return recentBpm[(nextBpm + PULSE_BEATS - 1) % PULSE_BEATS];
}

// steady once the last PULSE_BEATS readings are all within PULSE_TOLERANCE of their average
bool pulseStable() {
    if (bpmCount < PULSE_BEATS) {
        return false;
    }
    int total = 0;
    for (int i = 0; i < PULSE_BEATS; i++) {
        total += recentBpm[i];
    }
    float average = total / (float)PULSE_BEATS;
    for (int i = 0; i < PULSE_BEATS; i++) {
        if (abs(recentBpm[i] - average) > average * PULSE_TOLERANCE) {
            return false;
        }
    }
    return true;
}


// ---------- a reading: only when the page's Measure button starts one ----------
// the sensor only sees light, with no finger it still finds "beats" in the noise,
// so nothing is shown or sent unless a reading was started

// true while a reading is going, from Measure until it's steady or times out
bool measuring = false;
unsigned long measureStartTime = 0;

// how the last reading ended: "" (none yet), "done" or "timeout"
String measureResult = "";

// the last finished reading, stays until the next one
int lastSteadyBpm = 0;

void startMeasuring() {
    // forget beats from before, only this reading counts
    bpmCount = 0;
    nextBpm = 0;
    measuring = true;
    measureStartTime = millis();
    measureResult = "";
}

bool heartRateOk(int bpm) {
    return bpm >= HEART_RATE_LOW && bpm <= HEART_RATE_HIGH;
}

// for the dashboard: "normal", "a little low/high" (within HEART_RATE_WARN), "too low/high"
String heartStatus(int bpm) {
    if (heartRateOk(bpm)) {
        return "normal";
    }
    String side = bpm < HEART_RATE_LOW ? "low" : "high";
    bool near = bpm >= HEART_RATE_LOW - HEART_RATE_WARN && bpm <= HEART_RATE_HIGH + HEART_RATE_WARN;
    return (near ? "a little " : "too ") + side;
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

// average of the beats collected so far, 0 if none
int averageBpm() {
    if (bpmCount == 0) {
        return 0;
    }
    int total = 0;
    for (int i = 0; i < bpmCount; i++) {
        total += recentBpm[i];
    }
    return total / bpmCount;
}

// the reading is over: play the tune, keep it and send it to the dashboard
// result = "done" (steady) or "rough" (time ran out, average of the beats it got)
void finishReading(int bpm, String result) {
    measuring = false;
    measureResult = result;
    lastSteadyBpm = bpm;
    playResult(bpm);
    sendToDashboard("{\"heart_rate\":" + String(bpm) + ",\"heart_status\":\"" + heartStatus(bpm) + "\"}");
    if (!heartRateOk(bpm)) {
        sendToDashboard("{\"alert\":\"heart rate " + String(bpm) + " is " + heartStatus(bpm) + "\"}");
    }
    countCheckin();
    Serial.println("heart rate: " + String(bpm) + " (" + result + ")");
}

void updateCheckin() {
    if (!measuring) {
        return;
    }

    if (pulseStable()) {
        finishReading(getBpm(), "done");
        return;
    }

    // time's up: use the beats it got, even if they weren't steady
    // no beats at all: one low beep, nothing to show
    if (millis() - measureStartTime >= MEASURE_TIMEOUT) {
        int bpm = averageBpm();
        if (bpm > 0) {
            finishReading(bpm, "rough");
        } else {
            measuring = false;
            measureResult = "timeout";
            Note fail[] = {{NOTE_FS6, 300}};
            playMelody(fail, 1);
            Serial.println("heart rate: no beats");
        }
    }
}

String pulseJson() {
    // raw reading and how much the filtered signal swung since the last read, for the debug line
    PulseSensor::Diagnostics sensor = PulseSensorAmped.getDiagnostics();
    return "{\"measuring\":" + String(measuring ? "true" : "false") +
           ",\"result\":\"" + measureResult + "\",\"last\":" + String(lastSteadyBpm) +
           ",\"beats\":" + String(bpmCount) + ",\"need\":" + String(PULSE_BEATS) +
           ",\"raw\":" + String(sensor.raw) + ",\"amp\":" + String(sensor.peakToPeak) + "}";
}
