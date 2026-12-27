/**
 * Example only. enabled is false. Replace nothing in the public site bundle.
 * A real config belongs to one operator and must not be committed or shipped
 * inside a page that other people load.
 */
var GsaMeshMqttConfig = {
  enabled: false,
  url: "wss://YOUR_BROKER.example:8084/mqtt",
  username: "YOUR_BROKER_USERNAME",
  password: "YOUR_BROKER_PASSWORD",
  subscribe: "msh/US/2/json/LongFast/#",
  publish: "msh/US/2/json/mqtt/",
  gatewayDecimal: 0,
  channelIndex: 0,
  hopLimit: 0,
  sendPosition: false
};
