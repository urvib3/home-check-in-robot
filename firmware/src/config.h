#pragma once

#include "Particle.h"

// pins and settings for the whole robot, see the pin map in CLAUDE.md

// TB6612FNG motor driver (A = left, B = right)
// PWMA, PWMB and STBY are tied to 3.3V so the motors always run full speed
const int PIN_AIN1 = A1;
const int PIN_AIN2 = D17;
const int PIN_BIN1 = D18;
const int PIN_BIN2 = D19;

// -1 if a wheel spins backward when driving forward
const int LEFT_DIRECTION = 1;
const int RIGHT_DIRECTION = 1;

// how long one drive command runs before the motors stop on their own
// the phone keeps sending commands, so a new one renews the move
// short turns so the phone can look again before turning more (stop-and-look)
const unsigned long MOVE_TIME = 600;
const unsigned long TURN_TIME = 200;

// qwiic oled has reset hard-wired so pick any unused pin
#define PIN_RESET 9
#define DC_JUMPER 1
