#include "motors.h"
#include "config.h"

// based on the ble car from a9 and
// https://learn.sparkfun.com/tutorials/sparkfun-inventors-kit-experiment-guide---v40

// spin one motor, speed is -255 to 255 (negative = reverse, 0 = stop)
void setMotor(int pin1, int pin2, int pinPwm, int speed) {
    digitalWrite(pin1, speed > 0 ? HIGH : LOW);
    digitalWrite(pin2, speed < 0 ? HIGH : LOW);
    analogWrite(pinPwm, abs(speed), MOTOR_PWM_FREQUENCY);
}

void setMotors(int leftSpeed, int rightSpeed) {
    setMotor(PIN_AIN1, PIN_AIN2, PIN_PWMA, leftSpeed * LEFT_DIRECTION);
    setMotor(PIN_BIN1, PIN_BIN2, PIN_PWMB, rightSpeed * RIGHT_DIRECTION);
}

void driveForward() { setMotors(DRIVE_SPEED, DRIVE_SPEED); }
void driveReverse() { setMotors(-DRIVE_SPEED, -DRIVE_SPEED); }
void turnLeft() { setMotors(-TURN_SPEED, TURN_SPEED); }
void turnRight() { setMotors(TURN_SPEED, -TURN_SPEED); }
void stopMotors() { setMotors(0, 0); }

void setupMotors() {
    pinMode(PIN_AIN1, OUTPUT);
    pinMode(PIN_AIN2, OUTPUT);
    pinMode(PIN_PWMA, OUTPUT);
    pinMode(PIN_BIN1, OUTPUT);
    pinMode(PIN_BIN2, OUTPUT);
    pinMode(PIN_PWMB, OUTPUT);
    stopMotors();
}
