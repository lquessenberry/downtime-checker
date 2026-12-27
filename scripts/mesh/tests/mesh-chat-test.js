"use strict";

var chat = require("../../../globalstatus/mesh-chat.js");
var failed = 0;

function check(ok, label) {
  if (ok) {
    console.log("ok  " + label);
    return;
  }
  failed += 1;
  console.log("FAIL " + label);
}

check(chat.cleanText("<b>hi</b>") === "hi", "strip tags");
check(chat.cleanText("&lt;b&gt;yo&lt;/b&gt;") === "yo", "decode then strip");
check(chat.cleanText("hello\nthere") === "hello there", "control characters become a space");
check(chat.cleanText("see https://example.com/x now") === "see now", "url removed");
check(chat.cleanText("www.example.com") === "", "www removed");
check(chat.cleanText("a\u0001b") === "ab", "control byte removed");

check(chat.validNick("ab") === true, "nick ab");
check(chat.validNick("a") === false, "nick too short");
check(chat.validNick("has space") === false, "nick space");
check(chat.validNick("name_1-ok") === true, "nick symbols");
check(chat.validNick("a".repeat(25)) === false, "nick too long");
check(chat.validRoom("global") === true, "room global");
check(chat.validRoom("") === false, "room empty");

var ny = chat.blurPair(40.7128, -74.006);
check(ny && ny.lat === 40.75 && ny.lon === -74, "blur New York");
var cape = chat.blurPair(-33.9249, 18.4241);
check(cape && cape.lat === -34 && cape.lon === 18.5, "blur Cape Town");
check(chat.blurPair(91, 0) === null, "blur rejects off-globe");
check(chat.blurPair(null, 10) === null, "blur needs both");

check(chat.allowNetwork({ send: false, recv: false, area: true }) === false, "area alone makes no request");
check(chat.allowNetwork({ send: false, recv: false, radio: true }) === false, "radio alone makes no request");
check(chat.allowNetwork({ send: false, recv: false }) === false, "both switches off");
check(chat.allowNetwork({ send: true, recv: false }) === true, "send alone may post");
check(chat.allowNetwork({ send: false, recv: true }) === true, "receive alone may poll");
check(chat.wantsRadio({}) === false, "radio defaults off");
check(chat.wantsRadio({ radio: true }) === true, "radio can be on");
check(chat.viaLabel({ source: "mesh" }) === "via mesh", "mesh tag");
check(chat.viaLabel({ source: "web" }) === "via web", "web tag");
check(chat.viaLabel({}) === "via web", "missing source is web");
check(chat.utf8Bytes("hi") === 2, "ascii bytes");
check(chat.utf8Bytes("é") === 2, "utf-8 bytes");
check(chat.utf8Bytes("a".repeat(201)) === 201, "over the mesh cap");

if (failed > 0) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all passed");
