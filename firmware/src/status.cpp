#include "status.h"
#include "mission.h"
#include "obstacle.h"
#include "checkin.h"

String statusJson() {
    return "{\"mission\":\"" + getMission() + "\",\"dist\":" + String(getDistance(), 1) +
           ",\"pulse\":" + pulseJson() + "}";
}
