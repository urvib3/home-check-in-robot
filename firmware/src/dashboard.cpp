#include "dashboard.h"
#include "mission.h"

// based on
// https://docs.particle.io/reference/device-os/api/cloud-functions/particle-publish/

// the mission we last sent, so each change goes out once
String sentMission = "idle";

void sendToDashboard(String key, int value) {
    Particle.publish("dashboard", "{\"" + key + "\":" + String(value) + "}");
    Serial.println("dashboard: " + key + " = " + String(value));
}

void sendToDashboard(String key, String value) {
    Particle.publish("dashboard", "{\"" + key + "\":\"" + value + "\"}");
    Serial.println("dashboard: " + key + " = " + value);
}

void updateDashboard() {
    // missions are set from the page in a cloud function, send them from loop() instead
    if (getMission() != sentMission && Particle.connected()) {
        sentMission = getMission();
        sendToDashboard("mission", sentMission);
    }
}
