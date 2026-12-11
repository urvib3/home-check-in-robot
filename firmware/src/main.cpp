#include "Particle.h"
SYSTEM_MODE(AUTOMATIC);
SYSTEM_THREAD(ENABLED);
SerialLogHandler logHandler(LOG_LEVEL_WARN);

#include "config.h"
#include "cloud.h"
#include "drive.h"
#include "obstacle.h"
#include "servos.h"
#include "heart.h"
#include "speaker.h"
#include "led.h"

/*
  home check-in robot (TAC 348 final project)

  the robot goes to a person, or finds water and brings it to them, and checks their heart rate
  the iphone on the robot runs the page (web/index.html): its camera finds the person or the
  water and sends short drive moves through the particle cloud (see cloud.h)
  every move only runs for a short time, so if the phone stops sending, the robot stops
  any other device (like a laptop) can start a mission or drive by hand from the same page

  test without the phone: console.particle.io -> device -> functions -> drive -> "left"
*/

void setup() {
    Serial.begin(9600);

    // register first so the functions show up as soon as we're connected
    setupCloud();

    setupObstacle();
    setupDrive();
    setupServos();
    setupPulse();
    setupSpeaker();
    setupLed();
    Serial.println("Setup complete");
}

void loop() {
    // read the distance first so drive can stop for anything in the way
    updateObstacle();

    // stops the motors when the current move runs out
    updateDrive();

    // keeps the gripper arms where they were told to go
    updateServos();

    // heart rate check-in: read the pulse, play the tune once it's steady
    updatePulse();
    updateCheckin();
    updateSpeaker();

    // blinks the led while it's looking for someone
    updateLed();

    // mission changes go to the dashboard
    updateCloud();
}
