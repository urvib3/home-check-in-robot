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

void openLeft() { moveServo(leftServo, PIN_LEFT_SERVO, LEFT_OPEN_ANGLE); }
void closeLeft() { moveServo(leftServo, PIN_LEFT_SERVO, LEFT_CLOSED_ANGLE); }
void openRight() { moveServo(rightServo, PIN_RIGHT_SERVO, RIGHT_OPEN_ANGLE); }
void closeRight() { moveServo(rightServo, PIN_RIGHT_SERVO, RIGHT_CLOSED_ANGLE); }

// true if the text is a whole number from 0 to 180
bool isAngle(String text) {
    if (text.length() == 0) {
        return false;
    }
    for (unsigned int i = 0; i < text.length(); i++) {
        if (!isDigit(text.charAt(i))) {
            return false;
        }
    }
    return text.toInt() <= 180;
}

int servoCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    if (cmd == "open") {
        openLeft();
        openRight();
    } else if (cmd == "close") {
        closeLeft();
        closeRight();
    } else if (cmd == "left open") {
        openLeft();
    } else if (cmd == "left close") {
        closeLeft();
    } else if (cmd == "right open") {
        openRight();
    } else if (cmd == "right close") {
        closeRight();
    } else if (cmd.startsWith("left ") && isAngle(cmd.substring(5))) {
        // "left 40": go straight to an angle, for finding good open / closed angles
        moveServo(leftServo, PIN_LEFT_SERVO, cmd.substring(5).toInt());
    } else if (cmd.startsWith("right ") && isAngle(cmd.substring(6))) {
        moveServo(rightServo, PIN_RIGHT_SERVO, cmd.substring(6).toInt());
    } else {
        return -1;
    }
    return 1;
}
