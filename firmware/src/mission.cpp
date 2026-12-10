#include "mission.h"

String mission = "idle";

int missionCommand(String cmd) {
    cmd.trim();
    cmd.toLowerCase();

    if (cmd == "idle" || cmd == "person" || cmd == "water" || cmd == "deliver") {
        mission = cmd;
        return 1;
    }
    return -1;
}

String getMission() {
    return mission;
}
