#include "drive.h"
#include "config.h"

// the move that is running, when it started, and how long it lasts
String currentMove = "stop";
unsigned long moveStartTime = 0;
unsigned long moveDuration = 0;

// spin one motor: 1 = forward, -1 = reverse, 0 = stop
void setMotor(int pin1, int pin2, int direction) {
    digitalWrite(pin1, direction > 0 ? HIGH : LOW);
    digitalWrite(pin2, direction < 0 ? HIGH : LOW);
}

void setMotors(int left, int right) {
    setMotor(PIN_AIN1, PIN_AIN2, left * LEFT_DIRECTION);
    setMotor(PIN_BIN1, PIN_BIN2, right * RIGHT_DIRECTION);
}

void stopMotors() {
    setMotors(0, 0);
    currentMove = "stop";
    moveDuration = 0;
}

void setupDrive() {
    pinMode(PIN_AIN1, OUTPUT);
    pinMode(PIN_AIN2, OUTPUT);
    pinMode(PIN_BIN1, OUTPUT);
    pinMode(PIN_BIN2, OUTPUT);
    stopMotors();
}

int driveCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    if (cmd == "stop") {
        stopMotors();
        return 1;
    }

    // turns spin in place, one wheel forward and one back
    if (cmd == "forward") {
        setMotors(1, 1);
        moveDuration = MOVE_TIME;
    } else if (cmd == "back") {
        setMotors(-1, -1);
        moveDuration = MOVE_TIME;
    } else if (cmd == "left") {
        setMotors(-1, 1);
        moveDuration = TURN_TIME;
    } else if (cmd == "right") {
        setMotors(1, -1);
        moveDuration = TURN_TIME;
    } else {
        return -1;
    }

    currentMove = cmd;
    moveStartTime = millis();
    return 1;
}

void updateDrive() {
    // move is over and no new command renewed it, stop
    if (moveDuration > 0 && millis() - moveStartTime >= moveDuration) {
        stopMotors();
    }
}

String getCurrentMove() {
    return currentMove;
}
