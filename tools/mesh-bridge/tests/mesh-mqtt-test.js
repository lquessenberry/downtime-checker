"use strict";

var mqtt = require("../browser/mesh-mqtt.js");
var failed = 0;

function check(ok, label) {
  if (ok) {
    console.log("ok  " + label);
    return;
  }
  failed += 1;
  console.log("FAIL " + label);
}

var example = {
  enabled: false,
  url: "wss://YOUR_BROKER.example:8084/mqtt",
  username: "YOUR_BROKER_USERNAME",
  password: "YOUR_BROKER_PASSWORD",
  hopLimit: 0,
  sendPosition: false
};
var problems = mqtt.configProblems(example);
check(problems.indexOf("enabled") !== -1, "example stays off");
check(problems.indexOf("url") !== -1, "example url is refused");
check(problems.indexOf("username") !== -1, "example username is refused");

var ready = mqtt.configProblems({
  enabled: true,
  url: "wss://broker.invalid:8084/mqtt",
  username: "operator",
  password: "not-a-real-secret",
  hopLimit: 0,
  sendPosition: false
});
check(ready.length === 0, "a private wss url can pass the guard");

check(mqtt.configProblems({
  enabled: true,
  url: "wss://broker.invalid:8084/mqtt",
  username: "operator",
  password: "not-a-real-secret",
  sendPosition: true
}).indexOf("position") !== -1, "position flag is refused");

var down = mqtt.downlink("hello mesh", 2130636288, 0);
check(down && down.type === "sendtext" && down.payload === "hello mesh", "sendtext");
check(down && down.latitude_i == null && down.type !== "sendposition", "no position fields");
check(mqtt.downlink("a".repeat(201), 2130636288, 0) === null, "201 bytes refused");
check(mqtt.uplinkText({ type: "position", payload: { latitude_i: 1 } }) === null, "position ignored");
check(mqtt.uplinkText({ type: "text", from: 5, payload: { text: "hi" } }).text === "hi", "text kept");
check(mqtt.uplinkText({ type: "text", payload: { text: "hi" } }).source === "mesh", "tag source mesh");

if (failed > 0) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all passed");
