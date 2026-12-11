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

// start a heart rate reading (the page's Measure button)
int measureFunction(String unused) {
    startMeasuring();
    Serial.println("measure");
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
    // initial state wants a list of [{"key":"heart_rate","value":72}, ...],
    // so turn {"heart_rate":72, ...} into that
    JSONValue data = JSONValue::parseCopy(json.c_str());
    JSONObjectIterator item(data);
    String events = "[";
    while (item.next()) {
        if (events.length() > 1) {
            events += ",";
        }
        String value = String(item.value().toString().data());
        if (item.value().isString()) {
            value = "\"" + value + "\"";
        }
        events += "{\"key\":\"" + String(item.name().data()) + "\",\"value\":" + value + "}";
    }
    events += "]";
    Particle.publish("dashboard", events);
    Serial.println("dashboard: " + events);
}

void countCheckin() {
    counts.checkins++;
    countsChanged = true;
}

// save the counts and send them all, with the % of missions that found their target
void sendCounts() {
    EEPROM.put(0, counts);

    int found = counts.visits + counts.waterDelivered;
    int finished = found + counts.missionsFailed;
    int findRate = finished > 0 ? found * 100 / finished : 0;
    sendToDashboard("{\"checkins\":" + String(counts.checkins) +
                    ",\"visits\":" + String(counts.visits) +
                    ",\"water_grabbed\":" + String(counts.waterDelivered) +
                    ",\"missions_failed\":" + String(counts.missionsFailed) +
                    ",\"find_rate\":" + String(findRate) + "}");
}


void setupCloud() {
    Particle.function("drive", driveFunction);
    Particle.function("servo", servoFunction);
    Particle.function("mission", missionFunction);
    Particle.function("led", ledFunction);
    Particle.function("report", reportFunction);
    Particle.function("measure", measureFunction);
    Particle.variable("status", statusJson);

    // counts from before the last reboot, or start at zero
    EEPROM.get(0, counts);
    if (counts.magic != COUNTS_MAGIC) {
        counts = {COUNTS_MAGIC, 0, 0, 0, 0};
        EEPROM.put(0, counts);
    }
}

void updateCloud() {
    // missions and counts change in cloud functions, send them from loop() instead
    if (mission != sentMission && Particle.connected()) {
        sentMission = mission;
        sendToDashboard("{\"mission\":\"" + sentMission + "\"}");
    }

    // a count changed (in a cloud function or a check-in), save and send them
    if (countsChanged && Particle.connected()) {
        countsChanged = false;
        sendCounts();
    }
}
