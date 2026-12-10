#include "pulse.h"
#include "config.h"

// based on how the PulseSensor playground finds beats (threshold crossing + time between beats)
// https://github.com/WorldFamousElectronics/PulseSensorPlayground

// top and bottom of the wave let go this much each sample so they follow the signal
const int WAVE_DECAY = 2;

// a beat is when the signal rises past 60% of the way from bottom to top,
// and it has to drop back under 40% before the next one counts
const float BEAT_HIGH = 0.6;
const float BEAT_LOW = 0.4;

// beats closer than this are noise (200 bpm), farther apart than this is a missed beat (30 bpm)
const unsigned long MIN_BEAT_GAP = 300;
const unsigned long MAX_BEAT_GAP = 2000;

// need at least this many gaps before showing a bpm
const int MIN_BEATS_FOR_BPM = 3;

// the wave and the last beat
int lastSignal = 0;
int waveTop = 0;
int waveBottom = 4095;
bool aboveThreshold = false;
unsigned long lastBeatTime = 0;
unsigned long lastSampleTime = 0;
bool newBeat = false;

// time between the last few beats (ms), oldest gets replaced first
unsigned long beatGaps[PULSE_BEATS];
int gapCount = 0;
int nextGap = 0;

void clearBeats() {
    gapCount = 0;
    nextGap = 0;
}

void countBeat(unsigned long now) {
    unsigned long gap = now - lastBeatTime;
    lastBeatTime = now;
    newBeat = true;

    // first beat after a pause only starts the timer
    if (gap > MAX_BEAT_GAP) {
        return;
    }
    beatGaps[nextGap] = gap;
    nextGap = (nextGap + 1) % PULSE_BEATS;
    if (gapCount < PULSE_BEATS) {
        gapCount++;
    }
}

void setupPulse() {
    pinMode(PIN_PULSE, INPUT);
}

void updatePulse() {
    if (millis() - lastSampleTime < PULSE_SAMPLE_INTERVAL) {
        return;
    }
    lastSampleTime = millis();
    unsigned long now = lastSampleTime;
    int signal = analogRead(PIN_PULSE);
    lastSignal = signal;

    // follow the top and bottom of the wave, slowly letting go so it adapts
    waveTop = signal > waveTop ? signal : waveTop - WAVE_DECAY;
    waveBottom = signal < waveBottom ? signal : waveBottom + WAVE_DECAY;
    if (waveTop < waveBottom) {
        waveTop = waveBottom;
    }
    int amplitude = waveTop - waveBottom;
    int high = waveBottom + amplitude * BEAT_HIGH;
    int low = waveBottom + amplitude * BEAT_LOW;

    // rising edge = heartbeat, a flat or tiny wave means no finger
    if (!aboveThreshold && signal > high) {
        aboveThreshold = true;
        bool fingerOn = amplitude >= PULSE_MIN_AMPLITUDE && amplitude <= PULSE_MAX_AMPLITUDE;
        if (fingerOn && now - lastBeatTime >= MIN_BEAT_GAP) {
            countBeat(now);
        }
    } else if (aboveThreshold && signal < low) {
        aboveThreshold = false;
    }

    // no beat for a while, finger is off
    if (now - lastBeatTime > FINGER_TIMEOUT) {
        clearBeats();
    }
}

int pulseSignal() {
    return lastSignal;
}

int pulseAmplitude() {
    return waveTop - waveBottom;
}

int pulseBeatCount() {
    return gapCount;
}

bool beatDetected() {
    bool beat = newBeat;
    newBeat = false;
    return beat;
}

// average time between beats in ms, 0 if not enough yet
unsigned long averageGap() {
    if (gapCount < MIN_BEATS_FOR_BPM) {
        return 0;
    }
    unsigned long total = 0;
    for (int i = 0; i < gapCount; i++) {
        total += beatGaps[i];
    }
    return total / gapCount;
}

// 0 if there's no reading or it can't be a real heart rate
int getBpm() {
    unsigned long gap = averageGap();
    if (gap == 0) {
        return 0;
    }
    int bpm = 60000 / gap;
    return (bpm >= PULSE_MIN_BPM && bpm <= PULSE_MAX_BPM) ? bpm : 0;
}

bool pulseStable() {
    if (gapCount < PULSE_BEATS || getBpm() == 0) {
        return false;
    }
    // every gap within PULSE_TOLERANCE of the average
    unsigned long average = averageGap();
    for (int i = 0; i < gapCount; i++) {
        long difference = (long)beatGaps[i] - (long)average;
        if (abs(difference) > average * PULSE_TOLERANCE) {
            return false;
        }
    }
    return true;
}
