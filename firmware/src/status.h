#pragma once

#include "Particle.h"

// everything the page shows in one read (the "status" cloud variable), ex:
// {"mission":"idle","dist":42.0,"pulse":{"bpm":72,"steady":true,...}}
// dist = distance sensor in cm (-1 = no reading), pulse = same as pulseJson()
String statusJson();
