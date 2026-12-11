#include "led.h"
#include "config.h"

// based on
// https://docs.particle.io/reference/device-os/api/input-output/analogwrite-pwm/

// what the led is doing, and for flashing: on or off right now, and when it last switched
String ledMode = "dim";
bool flashOn = false;
unsigned long lastFlashTime = 0;

// brightness 0-255, same pwm frequency as the motors and servos (they share one timer)
void writeLed(int brightness) {
    if (LED_COMMON_ANODE) {
        // common leg on 3V3: the pin pulls the led low to turn it on
        brightness = 255 - brightness;
    }
    analogWrite(PIN_LED, brightness, PWM_FREQUENCY);
}

void setupLed() {
    pinMode(PIN_LED, OUTPUT);
    writeLed(LED_DIM);
}

int ledCommand(String mode) {
    mode.trim();
    mode.toLowerCase();

    if (mode == "dim") {
        writeLed(LED_DIM);
    } else if (mode == "bright") {
        writeLed(LED_BRIGHT);
    } else if (mode == "flash") {
        // start on, updateLed() takes it from here
        flashOn = true;
        lastFlashTime = millis();
        writeLed(LED_BRIGHT);
    } else {
        return -1;
    }
    ledMode = mode;
    return 1;
}

void updateLed() {
    if (ledMode != "flash" || millis() - lastFlashTime < LED_FLASH_TIME) {
        return;
    }
    lastFlashTime = millis();
    flashOn = !flashOn;
    writeLed(flashOn ? LED_BRIGHT : 0);
}
