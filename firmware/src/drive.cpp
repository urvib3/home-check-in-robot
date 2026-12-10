#include "drive.h"
#include "config.h"
#include "motors.h"
#include "obstacle.h"

// the move that is running, when it started, and how long it lasts
String currentMove = "stop";
unsigned long moveStartTime = 0;
unsigned long moveDuration = 0;

void stopDrive() {
    stopMotors();
    currentMove = "stop";
    moveDuration = 0;
}

void setupDrive() {
    setupMotors();
    stopDrive();
}

int driveCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    // the arrow pad adds " hold" (ex: "left hold")
    // a held move lasts longer so it doesn't stutter between renewals
    bool hold = cmd.endsWith(" hold");
    if (hold) {
        cmd = cmd.substring(0, cmd.length() - 5);
    }

    if (cmd == "stop") {
        stopDrive();
        return 1;
    }

    // something in the way, don't go forward (turns and back still work)
    if (cmd == "forward" && obstacleAhead()) {
        stopDrive();
        return 0;
    }

    if (cmd == "forward") {
        driveForward();
        moveDuration = MOVE_TIME;
    } else if (cmd == "back") {
        driveReverse();
        moveDuration = MOVE_TIME;
    } else if (cmd == "left") {
        turnLeft();
        moveDuration = TURN_TIME;
    } else if (cmd == "right") {
        turnRight();
        moveDuration = TURN_TIME;
    } else {
        return -1;
    }

    if (hold) {
        moveDuration = HOLD_TIME;
    }
    currentMove = cmd;
    moveStartTime = millis();
    return 1;
}

void updateDrive() {
    // something showed up in front while driving forward, stop
    if (currentMove == "forward" && obstacleAhead()) {
        stopDrive();
    }

    // move is over and no new command renewed it, stop
    if (moveDuration > 0 && millis() - moveStartTime >= moveDuration) {
        stopDrive();
    }
}

String getCurrentMove() {
    return currentMove;
}
