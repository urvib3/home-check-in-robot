#include "obstacle.h"
#include "config.h"

// based on
// https://learn.sparkfun.com/tutorials/sparkfun-inventors-kit-experiment-guide---v40

// set by the echo interrupt: when the echo started and how long it lasted (microseconds)
volatile unsigned long echoStart = 0;
volatile unsigned long echoTime = 0;
volatile bool echoDone = false;

// last distance and when we got it
float distance = -1;
unsigned long lastReadingTime = 0;
unsigned long lastPingTime = 0;

// echo pin goes high when the ping leaves and low when it comes back
void onEcho() {
    if (digitalRead(PIN_ECHO) == HIGH) {
        echoStart = micros();
    } else {
        echoTime = micros() - echoStart;
        echoDone = true;
    }
}

void setupObstacle() {
    pinMode(PIN_TRIG, OUTPUT);
    digitalWrite(PIN_TRIG, LOW);

    // pulldown so an unplugged sensor reads as "no echo" instead of noise
    pinMode(PIN_ECHO, INPUT_PULLDOWN);
    attachInterrupt(PIN_ECHO, onEcho, CHANGE);
}

void updateObstacle() {
    // new echo came back, sound goes about 58 microseconds per cm there and back
    if (echoDone) {
        echoDone = false;
        distance = echoTime / 58.0;
        lastReadingTime = millis();
    }

    // a 10 microsecond pulse on trig sends one ping
    if (millis() - lastPingTime >= PING_INTERVAL) {
        digitalWrite(PIN_TRIG, HIGH);
        delayMicroseconds(10);
        digitalWrite(PIN_TRIG, LOW);
        lastPingTime = millis();
    }

    // no echo in a while, sensor is missing or unplugged
    if (millis() - lastReadingTime > READING_TIMEOUT) {
        distance = -1;
    }
}

float getDistance() {
    return distance;
}

// no reading counts as clear so the robot still drives without the sensor
bool obstacleWithin(float limit) {
    return distance > 0 && distance < limit;
}

bool obstacleAhead() {
    return obstacleWithin(STOP_DISTANCE);
}
