#include "servos.h"
#include "config.h"

// based on
// https://docs.particle.io/reference/device-os/api/servo/servo/

Servo clawServo;
Servo doorServo;

void openClaw() { clawServo.write(CLAW_OPEN_ANGLE); }
void closeClaw() { clawServo.write(CLAW_CLOSED_ANGLE); }
void openDoor() { doorServo.write(DOOR_OPEN_ANGLE); }
void closeDoor() { doorServo.write(DOOR_CLOSED_ANGLE); }

void setupServos() {
    clawServo.attach(PIN_CLAW_SERVO);
    doorServo.attach(PIN_DOOR_SERVO);
    closeClaw();
    closeDoor();
}

int servoCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    if (cmd == "claw open") {
        openClaw();
    } else if (cmd == "claw close") {
        closeClaw();
    } else if (cmd == "door open") {
        openDoor();
    } else if (cmd == "door close") {
        closeDoor();
    } else {
        return -1;
    }
    return 1;
}
