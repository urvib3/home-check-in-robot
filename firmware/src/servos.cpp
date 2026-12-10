#include "servos.h"
#include "config.h"

// based on
// https://docs.particle.io/reference/device-os/api/servo/servo/

Servo leftServo;
Servo rightServo;

// attach on the first move so a servo doesn't jump at power on
void moveServo(Servo &servo, int pin, int angle) {
    if (!servo.attached()) {
        servo.attach(pin);
    }
    servo.write(angle);
}

// the right servo faces the other way, so it mirrors the left (180 - angle)
void openLeft() { moveServo(leftServo, PIN_LEFT_SERVO, OPEN_ANGLE); }
void closeLeft() { moveServo(leftServo, PIN_LEFT_SERVO, CLOSED_ANGLE); }
void openRight() { moveServo(rightServo, PIN_RIGHT_SERVO, 180 - OPEN_ANGLE); }
void closeRight() { moveServo(rightServo, PIN_RIGHT_SERVO, 180 - CLOSED_ANGLE); }

int servoCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    if (cmd == "left open") {
        openLeft();
    } else if (cmd == "left close") {
        closeLeft();
    } else if (cmd == "right open") {
        openRight();
    } else if (cmd == "right close") {
        closeRight();
    } else {
        return -1;
    }
    return 1;
}
