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

// motors and the led run their pwm at the servo frequency (50 Hz)
// all pwm pins share one timer, so a different frequency scrambles the servo signal
// and the gripper arms jump to random angles while driving
const int PWM_FREQUENCY = 50;

// -1 if a wheel spins backward when driving forward
// (or swap that motor's red and black wires)
const int LEFT_DIRECTION = -1;
const int RIGHT_DIRECTION = -1;

// how long one drive command runs before the motors stop on their own
// the phone keeps sending commands, so a new one renews the move
// short turns so the phone can look again before turning more (stop-and-look)
const unsigned long MOVE_TIME = 600;
const unsigned long TURN_TIME = 200;

// slow moves ("back slow", "left slow") for lining up with the bottle or a person up close
// slower and shorter so it doesn't overshoot (too slow and the wheels won't move at all)
const int SLOW_DRIVE_SPEED = 160;
const int SLOW_TURN_SPEED = 150;
const unsigned long SLOW_MOVE_TIME = 300;
const unsigned long SLOW_TURN_TIME = 100;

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

// re-send each servo's angle this often so it holds its spot (ms)
const unsigned long SERVO_REFRESH = 500;

// servo angles (0-180), each arm tuned on its own
const int LEFT_OPEN_ANGLE = 150;
const int LEFT_CLOSED_ANGLE = 130;
const int RIGHT_OPEN_ANGLE = 80;
const int RIGHT_CLOSED_ANGLE = 120;

// pulse sensor: purple signal wire here, red to 3V3, black to GND
const int PIN_PULSE = A0;

// time between pulse readings (10 ms = 100 readings a second)
const unsigned long PULSE_SAMPLE_INTERVAL = 10;

// the wave has to swing at least this much (out of 4095) to count as a finger on the sensor,
// and less than the max (a loose or unplugged sensor swings all over the place)
const int PULSE_MIN_AMPLITUDE = 100;
const int PULSE_MAX_AMPLITUDE = 2500;

// readings outside this can't be a real heart rate, it's noise
const int PULSE_MIN_BPM = 40;
const int PULSE_MAX_BPM = 180;

// beats averaged into the bpm, all of them have to be within PULSE_TOLERANCE
// of the average for the reading to count as steady (0.15 = 15%)
const int PULSE_BEATS = 8;
const float PULSE_TOLERANCE = 0.15;

// no beat for this long means the finger is off
const unsigned long FINGER_TIMEOUT = 3000;

// healthy range, outside it the speaker plays the alarm and an "alert" event goes out
const int HEART_RATE_LOW = 50;
const int HEART_RATE_HIGH = 110;

// speaker: + leg through a 330 ohm resistor to RX (D9), - leg to GND
// D9 isn't a pwm pin, so beeping can't change the servos' pwm timer
const int PIN_SPEAKER = D9;

// status led: blue leg of the rgb led through the 100 ohm resistor to D1, common leg to GND
// D1 is the only pwm pin left (the others run the motors and servos), pwm = dim vs bright
const int PIN_LED = D1;

// true if the common leg goes to 3V3 instead of GND (common anode), then the pin pulls it on
const bool LED_COMMON_ANODE = false;

// brightness 0-255: light blue (the default) and bright blue (going to someone)
const int LED_DIM = 30;
const int LED_BRIGHT = 255;

// on / off time while flashing (looking for someone)
const unsigned long LED_FLASH_TIME = 250;
