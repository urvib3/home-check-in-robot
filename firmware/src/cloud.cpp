#include "cloud.h"
#include "drive.h"
#include "servos.h"
#include "led.h"
#include "obstacle.h"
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

// dist = distance sensor in cm (-1 = no reading), pulse = pulseJson()
String statusJson() {
    return "{\"mission\":\"" + mission + "\",\"dist\":" + String(getDistance(), 1) +
           ",\"pulse\":" + pulseJson() + "}";
}


// ---------- dashboard ----------

void sendToDashboard(String key, int value) {
    Particle.publish("dashboard", "{\"" + key + "\":" + String(value) + "}");
    Serial.println("dashboard: " + key + " = " + String(value));
}

void sendToDashboard(String key, String value) {
    Particle.publish("dashboard", "{\"" + key + "\":\"" + value + "\"}");
    Serial.println("dashboard: " + key + " = " + value);
}


void setupCloud() {
    Particle.function("drive", driveFunction);
    Particle.function("servo", servoFunction);
    Particle.function("mission", missionFunction);
    Particle.function("led", ledFunction);
    Particle.variable("status", statusJson);
}

void updateCloud() {
    // missions are set in a cloud function, send them from loop() instead
    if (mission != sentMission && Particle.connected()) {
        sentMission = mission;
        sendToDashboard("mission", sentMission);
    }
}
