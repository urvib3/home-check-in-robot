#include "cloud.h"
#include "drive.h"
#include "servos.h"
#include "led.h"
#include "heart.h"

// based on
// https://docs.particle.io/reference/device-os/api/cloud-functions/particle-function/
// https://docs.particle.io/reference/device-os/api/cloud-functions/particle-publish/

// what the robot is doing, set from the page (laptop or phone)
// "idle" = nothing, "person" = go to a person, "water" = find water and grab it,
// "deliver" = holding the water, bring it to a person
String mission = "idle";

// the mission we last sent to the dashboard, so each change goes out once
String sentMission = "idle";

// counts for the dashboard, saved in eeprom so they survive a reboot
// magic marks that they were saved before (new eeprom is all 0xFF)
const uint32_t COUNTS_MAGIC = 0xC0FFEE01;
struct Counts {
    uint32_t magic;
    int checkins;
    int visits;
    int waterDelivered;
    int missionsFailed;
};
Counts counts;
bool countsChanged = false;


// ---------- cloud functions ----------

int driveFunction(String cmd) {
    int result = driveCommand(cmd);
    Serial.println("drive: " + cmd + " -> " + String(result));
    return result;
}

int servoFunction(String cmd) {
    int result = servoCommand(cmd);
    Serial.println("servo: " + cmd + " -> " + String(result));
    return result;
}

// how a mission went, from the phone on the robot
int reportFunction(String what) {
    what.trim();
    what.toLowerCase();
    Serial.println("report: " + what);

    if (what == "arrived") {
        counts.visits++;
    } else if (what == "delivered") {
        counts.waterDelivered++;
    } else if (what == "failed") {
        counts.missionsFailed++;
    } else if (what == "reset") {
        counts.checkins = counts.visits = counts.waterDelivered = counts.missionsFailed = 0;
    } else {
        return -1;
    }
    countsChanged = true;
    return 1;
}

int ledFunction(String mode) {
    int result = ledCommand(mode);
    Serial.println("led: " + mode + " -> " + String(result));
    return result;
}

// idle also stops the motors right away
// led: flash while it looks for someone, back to light blue when the mission is over
int missionFunction(String cmd) {
    cmd.trim();
    cmd.toLowerCase();
    Serial.println("mission: " + cmd);

    if (cmd == "idle") {
        stopDrive();
        ledCommand("dim");
    } else if (cmd == "person" || cmd == "water" || cmd == "deliver") {
        ledCommand("flash");
    } else {
        return -1;
    }
    mission = cmd;
    return 1;
}


// ---------- status variable ----------

// pulse = pulseJson()
String statusJson() {
    return "{\"mission\":\"" + mission + "\",\"pulse\":" + pulseJson() + "}";
}


// ---------- dashboard ----------

void sendToDashboard(String json) {
    Particle.publish("dashboard", json);
    Seri