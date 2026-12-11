#include "Particle.h"
SYSTEM_MODE(AUTOMATIC);
SYSTEM_THREAD(ENABLED);
SerialLogHandler logHandler(LOG_LEVEL_WARN);

#include "config.h"
#include "drive.h"
#include "display.h"
#include "obstacle.h"
#include "servos.h"
#include "pulse.h"
#include "speaker.h"
#include "checkin.h"
#include "mission.h"
#include "status.h"
#include "dashboard.h"

/*
  home check-in robot (TAC 348 final project)

  milestone part: phone navigation
  the iphone on the robot finds a person with its camera (web/index.html)
  and calls the "drive" cloud function with forward, back, left, right or stop
  every move only runs for a short time, so if the phone stops sending, the robot stops
  the arrow pad on the same page sends "forward hold" etc while an arrow is held

  test without the phone: console.particle.io -> device -> functions -> drive -> "left"

  missions: the page (laptop or phone) calls "mission" with person or water,
  the phone on the robot reads it from the "status" variable and does the driving
*/

// how many drive commands have come in (shown on the oled)
int commandCount = 0;

// cloud function "drive", called by the phone page
// returns 1 if it worked, 0 if blocked by an obstacle, -1 for an unknown command
int driveFunction(String cmd) {
    int result = driveCommand(cmd);
    if (result == 1) {
        commandCount++;
        // current move, so "left hold" shows as "left"
        showCommand(getCurrentMove(), commandCount);
    } else if (result == 0) {
        showCommand("blocked", commandCount);
    }
    Serial.println("drive: " + cmd + " -> " + String(result));
    return result;
}

// cloud function "servo", called by the gripper buttons on the phone page
// "open" / "close" for both arms, "left open" etc for one, or "left 40" to go to an angle
// returns 1 if it worked, -1 for an unknown command
int servoFunction(String cmd) {
    int result = servoCommand(cmd);
    Serial.println("servo: " + cmd + " -> " + String(result));
    return result;
}

// cloud function "mission", called by the buttons on the page (laptop or phone)
// "person", "water", "deliver" or "idle", the phone on the robot reads it and drives
// idle also stops the motors right away
// returns 1 if it worked, -1 for an unknown mission
int missionFunction(String cmd) {
    int result = missionCommand(cmd);
    if (result == 1 && getMission() == "idle") {
        stopDrive();
    }
    Serial.println("mission: " + cmd + " -> " + String(result));
    return result;
}

void setup() {
    Serial.begin(9600);

    // register first so the function shows up as soon as we're connected
    Particle.function("drive", driveFunction);
    Particle.function("servo", servoFunction);
    Particle.function("mission", missionFunction);
    Particle.variable("status", statusJson);

    setupObstacle();
    setupDrive();
    setupServos();
    setupPulse();
    setupSpeaker();
    setupDisplay();
    Serial.println("Setup complete");
}

void loop() {
    // read the distance first so drive can stop for anything in the way
    updateObstacle();

    // stops the motors when the current move runs out
    updateDrive();

    // keeps the gripper arms where they were told to go
    updateServos();

    // heart rate check-in: read the pulse, tick on beats, play the result tune
    updatePulse();
    updateCheckin();
    updateSpeaker();

    // mission changes go to the dashboard
    updateDashboard();
}
