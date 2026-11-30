#include "display.h"
#include "config.h"
#include "SparkFunMicroOLED.h"

MicroOLED oled(MODE_I2C, PIN_RESET, DC_JUMPER);

void setupDisplay() {
    oled.begin();
    showCommand("ready", 0);
}

void showCommand(String cmd, int count) {
    oled.clear(PAGE);

    oled.setFontType(0);
    oled.setCursor(0, 0);
    oled.print("phone cmd:");

    // command in the bigger font (fits 8 letters)
    oled.setFontType(1);
    oled.setCursor(0, 14);
    oled.print(cmd);

    oled.setFontType(0);
    oled.setCursor(0, 38);
    oled.print("#" + String(count));
    oled.display();
}
