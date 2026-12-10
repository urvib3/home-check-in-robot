#pragma once

#include "Particle.h"

// pins and settings for the whole robot, see the pin map in CLAUDE.md

// TB6612FNG motor driver (A = left, B = right)
// same wiring as the a9 ble car, STBY and VCC on 3.3V, VM on Li+
// left motor: red -> A02, black -> A01
// right motor: red -> B01, black -> B02
// leads are flipped on purpose, the motors face opposite ways on the chassis
const int PIN_AIN1 = D6;
const int PIN_AIN2 = D7;
const int PIN_PWMA = A2;
const int PIN_BIN1 = D5;
const int PIN_BIN2 = D4;
const int PIN_PWMB = A5;

// speeds (0-255), need to be tuned
const int DRIVE_SPEED = 200;
const int TURN_SPEED = 150;  // lower = slower, more exact turns

// -1 if a wheel spins backward when driving forward
// (or swap that motor's red and black wires)
const int LEFT_DIRECTION = -1;
const int RIGHT_DIRECTION = -1;

// how long one drive command runs before the motors stop on their own
// the phone keeps sending commands, so a new one renews the move
// short turns so the phone can look again before turning more (stop-and-look)
const unsigned long MOVE_TIME = 600;
const unsigned long TURN_TIME = 200;

// held arrow on the phone pad, renewed about every 0.5 s while held
// still stops on its own if the phone stops sending
const unsigned long HOLD_TIME = 1000;

// hc-sr04 ultrasonic sensor on the front
// VCC from VUSB (5V), echo through a divider so D10 only sees 3.3V
const int PIN_TRIG = A1;
const int PIN_ECHO = D10;

// forward stops when something is closer than this (30 cm = about a foot)
const float STOP_DISTANCE = 30.0;

// time between pings, an echo can take up to about 38 ms
const unsigned long PING_INTERVAL = 60;

// no echo for this long means the sensor is unplugged, stop blocking
const unsigned long READING_TIMEOUT = 500;

// gripper: two servos, one per arm
// white signal wire here, red to VUSB, black to GND
// D15 (MO) and D16 (MI) are the PWM pins left after the motors
const int PIN_LEFT_SERVO = D15;
const int PIN_RIGHT_SERVO = D16;

// left arm angles (0-180), the right arm mirrors them (180 - angle)
// zero is also the open position: press zero, then screw the arms on fully open
// closed needs to be tuned (bigger = pinches tighter)
const int ZERO_ANGLE = 0;
const int CLOSED_ANGLE = 90;

// qwiic oled has reset hard-wired so pick any unused pin
#define PIN_RESET 9
#define DC_JUMPER 1
