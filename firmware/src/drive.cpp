#include "drive.h"
#include "config.h"

// motor helpers based on the ble car from a9 and
// https://learn.sparkfun.com/tutorials/sparkfun-inventors-kit-experiment-guide---v40

// spin one motor, speed is -255 to 255 (negative = reverse, 0 = stop)
void setMotor(int pin1, int pin2, int pinPwm, int speed) {
    digitalWrite(pin1, speed > 0 ? HIGH : LOW);
    digitalWrite(pin2, speed < 0 ? HIGH : LOW);
    analogWrite(pinPwm, abs(speed), PWM_FREQUENCY);
}

void setMotors(int leftSpeed, int rightSpeed) {
    setMotor(PIN_AIN1, PIN_AIN2, PIN_PWMA, leftSpeed * LEFT_DIRECTION);
    setMotor(PIN_BIN1, PIN_BIN2, PIN_PWMB, rightSpeed * RIGHT_DIRECTION);
}

// straight moves add the trim so a weaker motor keeps up
void driveForward(int speed) { setMotors(min(speed + LEFT_TRIM, 255), min(speed + RIGHT_TRIM, 255)); }
void driveReverse(int speed) { setMotors(-min(speed + LEFT_TRIM, 255), -min(speed + RIGHT_TRIM, 255)); }
void turnLeft(int speed) { setMotors(-speed, speed); }
void turnRight(int speed) { setMotors(speed, -speed); }
void stopMotors() { setMotors(0, 0); }


// ---------- timed moves ----------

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
    pinMode(PIN_AIN1, OUTPUT);
    pinMode(PIN_AIN2, OUTPUT);
    pinMode(PIN_PWMA, OUTPUT);
    pinMode(PIN_BIN1, OUTPUT);
    pinMode(PIN_BIN2, OUTPUT);
    pinMode(PIN_PWMB, OUTPUT);
    stopDrive();
}

int driveCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    // the camera can add how long to move in ms at the end (ex: "left slow 150"),
    // short when it's nearly lined up or close, long when it's far
    unsigned long customTime = 0;
    int lastSpace = cmd.lastIndexOf(' ');
    if (lastSpace > 0 && isDigit(cmd.charAt(lastSpace + 1))) {
        customTime = constrain(cmd.substring(lastSpace + 1).toInt(), 0, 1500);
        cmd = cmd.substring(0, lastSpace);
    }

    // the arrow pad adds " hold" (ex: "left hold")
    // a held move lasts longer so it doesn't stutter between renewals
    bool hold = cmd.endsWith(" hold");
    if (hold) {
        cmd = cmd.substring(0, cmd.length() - 5);
    }

    // the camera adds " slow" (ex: "back slow") when it's close, to line up without overshooting
    bool slow = cmd.endsWith(" slow");
    if (slow) {
        cmd = cmd.substring(0, cmd.length() - 5);
    }
    int driveSpeed = slow ? SLOW_DRIVE_SPEED : DRIVE_SPEED;
    int turnSpeed = slow ? SLOW_TURN_SPEED : TURN_SPEED;
    unsigned long moveTime = slow ? SLOW_MOVE_TIME : MOVE_TIME;
    unsigned long turnTime = slow ? SLOW_TURN_TIME : TURN_TIME;

    if (cmd == "stop") {
        stopDrive();
        return 1;
    }

    if (cmd == "forward") {
        driveForward(driveSpeed);
        moveDuration = moveTime;
    } else if (cmd == "back") {
        driveReverse(driveSpeed);
        moveDuration = moveTime;
    } else if (cmd == "left") {
        turnLeft(turnSpeed);
        moveDuration = turnTime;
    } else if (cmd == "right") {
        turnRight(turnSpeed);
        moveDuration = turnTime;
    } else {
        return -1;
    }

    if (hold) {
        moveDuration = HOLD_TIME;
    } else if (customTime > 0) {
        moveDuration = customTime;
    }
    currentMove = cmd;
    moveStartTime = millis();
    return 1;
}

void updateDrive() {
    // move is over and no new command renewed it, stop
    if (moveDuration > 0 && millis() - moveStartTime >= moveDuration) {
        stopDrive();
    }
}
