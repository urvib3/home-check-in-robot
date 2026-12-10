// gripper buttons: open / close both arms, one arm at a time, or type an angle to calibrate

// gripper buttons have data-gripper="open" or "close" (both arms)
// one-arm buttons have data-servo="left" or "right" and data-action="open" or "close"
// go buttons have data-go="left" or "right" and send the angle typed in the box next to them
// onPress(cmd) sends the command, ex: "left open" or "right 120"
// a button turns red from the press u