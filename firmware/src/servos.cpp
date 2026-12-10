#include "servos.h"
#include "config.h"

// based on
// https://docs.particle.io/reference/device-os/api/servo/servo/

Servo leftServo;
Servo rightServo;
bool servosAttached = false;

// the servos face each other, so the right one mirrors the left
void moveArms(int angle) {
    // attach on the first move so the servos don't jump at power on
    if (!servosAttached) {
        leftServo.attach(PIN_LEFT_SERVO);
        rightServo.attach(PIN_RIGHT_SERVO);
        servosAttached = true;
    }
    leftServo.write(angle);
    rightServo.write(180 - angle);
}

// open is the zero position
void zeroGripper() { moveArms(ZERO_ANGLE); }
void openGripper() { moveArms(ZERO_ANGLE); }
void closeGripper() { moveArms(CLOSED_ANGLE); }

int servoCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    if (cmd == "zero") {
        zeroGripper();
    } else if (cmd == "open") {
        openGripper();
    } else if (cmd == "close") {
        closeGripper();
    } else {
        return -1;
    }
    return 1;
}
