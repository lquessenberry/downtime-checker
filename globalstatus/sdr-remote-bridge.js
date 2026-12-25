/* Global Status · Remote SDR (rtl_tcp / WebSocket Bridge)
 *
 * Streams raw unsigned 8-bit IQ (or HackRF signed 8-bit IQ via JSON bridge)
 * over ws:// or wss:// directly into the SDR Workbench DSP / waterfall /
 * audio / scanner pipeline.
 *
 * Standard rtl_tcp 5-byte big-endian commands:
 *   0x01  Set Frequency (Hz, uint32)
 *   0x02  Set Sample Rate (sps, uint32)
 *   0x03  Set Gain Mode (0 = auto, 1 = manual)
 *   0x04  Set Gain (tenths of dB, uint32)
 *   0x08  Set RTL AGC Mode (0 = off, 1 = on)
 *   0x0e  Set Bias-T (0 = off, 1 = on)
 */
(function (root) {
  "use strict";

  const KEY_URL = "gs-sdr-remote-url";
  const KEY_RATE = "gs-sdr-remote-rate";

  const RTL_TUNERS = {
    0: "Unknown",
    1: "E4000",
    2: "FC0012",
    3: "FC0013",
    4: "FC2580",
    5: "R820T",
    6: "R828D",
  };

  const RATE_PRESETS = [
    { hz: 1024000, label: "1.024 MSPS (Low BW)" },
    { hz: 1800000, label: "1.800 MSPS" },
    { hz: 2048000, label: "2.048 MSPS (RTL-SDR)" },
    { hz: 2400000, label: "2.400 MSPS (RTL-SDR)" },
    { hz: 2560000, label: "2.560 MSPS" },
    { hz: 8000000, label: "8.000 MSPS (HackRF)" },
    { hz: 10000000, label: "10.000 MSPS (HackRF)" },
  ];

  const CMD = {
    SET_FREQ: 0x01,
    SET_SAMPLE_RATE: 0x02,
    SET_GAIN_MODE: 0x03,
    SET_GAIN: 0x04,
    SET_AGC: 0x08,
    SET_BIAS_T: 0x0e,
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function savedUrl() {
    try { return localStorage.getItem(KEY_URL) || ""; } catch (e) { return ""; }
  }
  function saveUrl(url) {
    try { localStorage.setItem(KEY_URL, String(url || "").trim()); } catch (e) {}
  }
  function savedRate() {
    try {
      const n = Number(localStorage.getItem(KEY_RATE));
      return Number.isFinite(n) && n >= 225000 ? n : 2048000;
    } catch (e) { return 2048000; }
  }
  function saveRate(hz) {
    try { localStorage.setItem(KEY_RATE, String(Math.round(Number(hz) || 2048000))); } catch (e) {}
  }

  function normalizeWsUrl(raw) {
    const u = String(raw || "").trim();
    if (!u) throw new Error("Enter a Remote SDR WebSocket URL (e.g. ws://192.168.1.50:8765 or wss://sdr.example.com).");
    if (!/^wss?:\/\//i.test(u)) throw new Error("Remote SDR URL must start with ws:// or wss://");
    let parsed;
    try { parsed = new URL(u); } catch (e) { throw new Error("Invalid WebSocket URL."); }
    return parsed.toString();
  }

  function encodeRtlTcpCmd(cmd, value) {
    const buf = new ArrayBuffer(5);
    const dv = new DataView(buf);
    dv.setUint8(0, cmd & 0xff);
    dv.setUint32(1, (value >>> 0), false);
    return buf;
  }

  function fmtThroughput(bps) {
    if (!Number.isFinite(bps) || bps <= 0) return "0 KB/s";
    if (bps >= 1048576) return (bps / 1048576).toFixed(2) + " MB/s";
    return (bps / 1024).toFixed(0) + " KB/s";
  }

  function fmtBytes(n) {
    if (!Number.isFinite(n) || n <= 0) return "0 MB";
    if (n >= 1073741824) return (n / 1073741824).toFixed(2) + " GB";
    return (n / 1048576).toFixed(1) + " MB";
  }

  class RemoteRtlTcpDriver {
    constructor(url, opts) {
      const o = opts || {};
      this.remoteUrl = normalizeWsUrl(url);
      this.kind = "remote";
      this.remote = true;
      this.fmt = o.fmt === "s8" ? "s8" : "u8";
      this.name = o.name || "Remote SDR (rtl_tcp)";
      this.version = "ws";
      this.tuner = "";
      this.minHz = this.fmt === "s8" ? 1e6 : 24e6;
      this.maxHz = this.fmt === "s8" ? 6e9 : 1766e6;
      this.biasVolts = "Remote";
      this.running = false;
      this.biasT = false;
      this.freq = o.freq || 100e6;
      this.rate = o.rate || savedRate();
      this.gain = 50;
      this.gainText = "Auto";
      this.gainCount = 0;
      this.protocol = o.protocol || "rtl_tcp";
      this.jsonControl = Boolean(o.jsonControl);
      this.ws = null;
      this.headerChecked = false;
      this.onData = null;
      this.onDrop = null;
      this.onStatus = typeof o.onStatus === "function" ? o.onStatus : null;
      this.stats = {
        bytesIn: 0,
        bytesPerSec: 0,
        frames: 0,
        connectedAt: 0,
        lastFrameAt: 0,
      };
      this._windowBytes = 0;
      this._rateTimer = null;
      this._closing = false;
    }

    async open() {
      if (typeof root.WebSocket !== "function") {
        throw new Error("WebSocket is not supported in this browser.");
      }
      const url = this.remoteUrl;
      await new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          try { ws.close(); } catch (e) {}
          reject(new Error("Timed out connecting to Remote SDR at " + url));
        }, 10000);

        let ws;
        try {
          ws = new root.WebSocket(url);
        } catch (e) {
          clearTimeout(timer);
          reject(new Error("Failed to open WebSocket: " + (e && e.message ? e.message : String(e))));
          return;
        }
        ws.binaryType = "arraybuffer";
        this.ws = ws;

        ws.onopen = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.stats.connectedAt = Date.now();
          this._startRateMeter();
          this._wireSocket(ws);
          this._emitStatus();
          resolve(this);
        };
        ws.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          const mixed = root.location && root.location.protocol === "https:" && /^ws:\/\//i.test(url);
          reject(new Error(
            mixed
              ? "Blocked ws:// from HTTPS page. Use wss:// (TLS reverse proxy / Tailscale / Cloudflare Tunnel) or localhost."
              : "Could not connect to Remote SDR at " + url
          ));
        };
        ws.onclose = (ev) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(new Error("Remote SDR closed during handshake (code " + (ev && ev.code ? ev.code : 0) + ")."));
        };
      });
      return this;
    }

    _wireSocket(ws) {
      ws.onmessage = (ev) => {
        const data = ev.data;
        if (typeof data === "string") {
          this._handleText(data);
          return;
        }
        if (data instanceof ArrayBuffer) {
          this._handleBinary(data);
        } else if (data && typeof data.arrayBuffer === "function") {
          data.arrayBuffer().then((ab) => this._handleBinary(ab)).catch(() => {});
        }
      };
      ws.onerror = () => {
        if (this._closing) return;
        this._stopRateMeter();
        this.running = false;
        this._emitStatus();
        if (this.onDrop) this.onDrop(1, new Error("Remote SDR WebSocket error"));
      };
      ws.onclose = (ev) => {
        this._stopRateMeter();
        const wasClosing = this._closing;
        this.running = false;
        this._emitStatus();
        if (!wasClosing && this.onDrop) {
          this.onDrop(1, new Error("Remote SDR disconnected (code " + (ev && ev.code ? ev.code : 1000) + ")"));
        }
      };
    }

    _handleText(text) {
      let msg;
      try { msg = JSON.parse(text); } catch (e) { return; }
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "info" || msg.type === "hello") {
        this.jsonControl = true;
        if (msg.protocol) this.protocol = String(msg.protocol);
        if (msg.fmt === "s8" || msg.fmt === "u8") this.fmt = msg.fmt;
        if (msg.name) this.name = "Remote · " + String(msg.name).slice(0, 40);
        if (msg.tuner) this.tuner = String(msg.tuner).slice(0, 24);
        if (Number.isFinite(msg.minHz) && msg.minHz > 0) this.minHz = msg.minHz;
        if (Number.isFinite(msg.maxHz) && msg.maxHz > 0) this.maxHz = msg.maxHz;
        if (msg.fmt === "s8" && !msg.maxHz) { this.minHz = 1e6; this.maxHz = 6e9; }
        if (Number.isFinite(msg.rate) && msg.rate > 0) this.rate = msg.rate;
        this._emitStatus();
      }
    }

    _handleBinary(buf) {
      if (!buf || !buf.byteLength) return;
      let payload = buf;
      if (!this.headerChecked) {
        this.headerChecked = true;
        if (buf.byteLength >= 12) {
          const u8 = new Uint8Array(buf, 0, 12);
          // rtl_tcp dongle header starts with ASCII "RTL0"
          if (u8[0] === 0x52 && u8[1] === 0x54 && u8[2] === 0x4c && u8[3] === 0x30) {
            const dv = new DataView(buf, 0, 12);
            const tunerType = dv.getUint32(4, false);
            const gainCount = dv.getUint32(8, false);
            this.tuner = RTL_TUNERS[tunerType] || ("Tuner #" + tunerType);
            this.gainCount = gainCount;
            this.name = "Remote SDR · " + this.tuner;
            this.version = "rtl_tcp";
            this._emitStatus();
            if (buf.byteLength === 12) return;
            payload = buf.slice(12);
          }
        }
      }
      // Ensure even byte count (I/Q pairs)
      if ((payload.byteLength & 1) === 1) {
        if (payload.byteLength < 2) return;
        payload = payload.slice(0, payload.byteLength - 1);
      }
      this.stats.bytesIn += payload.byteLength;
      this._windowBytes += payload.byteLength;
      this.stats.frames += 1;
      this.stats.lastFrameAt = Date.now();
      if (this.running && this.onData) {
        this.onData(payload);
      }
    }

    _startRateMeter() {
      this._stopRateMeter();
      this._windowBytes = 0;
      this._rateTimer = setInterval(() => {
        this.stats.bytesPerSec = this._windowBytes;
        this._windowBytes = 0;
        this._emitStatus();
      }, 1000);
    }

    _stopRateMeter() {
      if (this._rateTimer) {
        clearInterval(this._rateTimer);
        this._rateTimer = null;
      }
      this.stats.bytesPerSec = 0;
    }

    _emitStatus() {
      if (this.onStatus) {
        try { this.onStatus(this); } catch (e) {}
      }
    }

    _sendRaw(buf) {
      if (this.ws && this.ws.readyState === 1) {
        this.ws.send(buf);
      }
    }

    _sendJson(cmd, value) {
      if (this.ws && this.ws.readyState === 1) {
        this.ws.send(JSON.stringify({ type: "cmd", cmd, value }));
      }
    }

    async setFrequency(hz) {
      hz = Math.round(Math.max(this.minHz, Math.min(this.maxHz, hz)));
      this.freq = hz;
      if (this.jsonControl || hz > 0xffffffff) {
        this._sendJson("freq", hz);
      }
      if (hz <= 0xffffffff) {
        this._sendRaw(encodeRtlTcpCmd(CMD.SET_FREQ, hz));
      }
    }

    async setSampleRate(sps) {
      sps = Math.round(Math.max(225000, Math.min(20000000, sps)));
      this.rate = sps;
      if (this.jsonControl) this._sendJson("rate", sps);
      this._sendRaw(encodeRtlTcpCmd(CMD.SET_SAMPLE_RATE, sps));
      this._emitStatus();
    }

    async setGainMode(manual) {
      const m = manual ? 1 : 0;
      if (this.jsonControl) this._sendJson("gainMode", m);
      this._sendRaw(encodeRtlTcpCmd(CMD.SET_GAIN_MODE, m));
    }

    async setAgc(on) {
      const v = on ? 1 : 0;
      if (this.jsonControl) this._sendJson("agc", v);
      this._sendRaw(encodeRtlTcpCmd(CMD.SET_AGC, v));
    }

    async setGain(pct) {
      const p = Math.max(0, Math.min(100, Number(pct) || 0));
      this.gain = p;
      if (p <= 0) {
        await this.setGainMode(false);
        await this.setAgc(true);
        this.gainText = "Auto";
        return;
      }
      const tenthsDb = Math.round((p / 100) * 496);
      await this.setGainMode(true);
      await this.setAgc(false);
      if (this.jsonControl) this._sendJson("gain", tenthsDb);
      this._sendRaw(encodeRtlTcpCmd(CMD.SET_GAIN, tenthsDb));
      this.gainText = (tenthsDb / 10).toFixed(1) + " dB";
    }

    async setBiasT(on) {
      this.biasT = Boolean(on);
      if (this.jsonControl) this._sendJson("biast", this.biasT ? 1 : 0);
      this._sendRaw(encodeRtlTcpCmd(CMD.SET_BIAS_T, this.biasT ? 1 : 0));
    }

    async start(onData, onDrop) {
      this.onData = onData;
      this.onDrop = onDrop;
      this.running = true;
      this._emitStatus();
    }

    async stop() {
      this.running = false;
      this.onData = null;
    }

    async close() {
      this._closing = true;
      this.running = false;
      this.onData = null;
      this.onDrop = null;
      this._stopRateMeter();
      if (this.ws) {
        try { this.ws.close(1000, "client disconnect"); } catch (e) {}
        this.ws = null;
      }
      this._emitStatus();
    }

    statusSummary() {
      if (!this.ws || this.ws.readyState !== 1) return "DISCONNECTED";
      const parts = ["LIVE"];
      if (this.tuner) parts.push(this.tuner);
      if (this.rate) parts.push((this.rate / 1e6).toFixed(2) + " MSPS");
      parts.push(fmtThroughput(this.stats.bytesPerSec));
      if (this.stats.bytesIn > 0) parts.push(fmtBytes(this.stats.bytesIn));
      return parts.join(" · ");
    }
  }

  function bridgeScriptText() {
    return [
      "#!/usr/bin/env python3",
      '"""',
      "rtl_tcp_ws_bridge.py - Zero-dependency Python 3 WebSocket <-> rtl_tcp / HackRF bridge",
      "for sdr-mesh.app and globalstatus.app Remote SDR.",
      "",
      "Usage (RTL-SDR via rtl_tcp):",
      "  1. Start rtl_tcp on your PC / Raspberry Pi:",
      "       rtl_tcp -a 127.0.0.1 -p 1234",
      "  2. Run this bridge (no pip packages required):",
      "       python3 rtl_tcp_ws_bridge.py --listen 0.0.0.0:8765 --rtl 127.0.0.1:1234",
      "  3. In SDR Workbench -> DEVICES -> Remote SDR, enter:",
      "       ws://<your-lan-ip>:8765",
      "     (For HTTPS pages over the internet, put behind Caddy/nginx/Tailscale/Cloudflare wss://)",
      "",
      "Usage (HackRF via hackrf_transfer):",
      "  python3 rtl_tcp_ws_bridge.py --listen 0.0.0.0:8765 --hackrf --freq 100000000 --rate 8000000",
      '"""',
      "import argparse",
      "import asyncio",
      "import base64",
      "import hashlib",
      "import json",
      "import shutil",
      "import struct",
      "import sys",
      "",
      'WS_MAGIC = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"',
      "",
      "",
      "def ws_encode_frame(payload: bytes, opcode: int = 0x2) -> bytes:",
      "    n = len(payload)",
      "    if n < 126:",
      "        hdr = struct.pack('!BB', 0x80 | opcode, n)",
      "    elif n < 65536:",
      "        hdr = struct.pack('!BBH', 0x80 | opcode, 126, n)",
      "    else:",
      "        hdr = struct.pack('!BBQ', 0x80 | opcode, 127, n)",
      "    return hdr + payload",
      "",
      "",
      "async def ws_handshake(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> bool:",
      "    raw = await reader.readuntil(b'\\r\\n\\r\\n')",
      "    lines = raw.decode('latin-1', errors='replace').split('\\r\\n')",
      "    headers = {}",
      "    for line in lines[1:]:",
      "        if ':' in line:",
      "            k, v = line.split(':', 1)",
      "            headers[k.strip().lower()] = v.strip()",
      "    key = headers.get('sec-websocket-key')",
      "    if not key:",
      "        writer.write(b'HTTP/1.1 400 Bad Request\\r\\n\\r\\n')",
      "        await writer.drain()",
      "        return False",
      "    accept = base64.b64encode(hashlib.sha1((key + WS_MAGIC).encode('ascii')).digest()).decode('ascii')",
      "    resp = (",
      "        'HTTP/1.1 101 Switching Protocols\\r\\n'",
      "        'Upgrade: websocket\\r\\n'",
      "        'Connection: Upgrade\\r\\n'",
      "        f'Sec-WebSocket-Accept: {accept}\\r\\n\\r\\n'",
      "    )",
      "    writer.write(resp.encode('ascii'))",
      "    await writer.drain()",
      "    return True",
      "",
      "",
      "async def ws_read_frame(reader: asyncio.StreamReader):",
      "    hdr = await reader.readexactly(2)",
      "    opcode = hdr[0] & 0x0F",
      "    masked = bool(hdr[1] & 0x80)",
      "    length = hdr[1] & 0x7F",
      "    if length == 126:",
      "        length = struct.unpack('!H', await reader.readexactly(2))[0]",
      "    elif length == 127:",
      "        length = struct.unpack('!Q', await reader.readexactly(8))[0]",
      "    mask = await reader.readexactly(4) if masked else b''",
      "    data = bytearray(await reader.readexactly(length))",
      "    if masked:",
      "        for i in range(length):",
      "            data[i] ^= mask[i & 3]",
      "    return opcode, bytes(data)",
      "",
      "",
      "async def handle_rtl_tcp(ws_reader, ws_writer, rtl_host: str, rtl_port: int):",
      "    rtl_r, rtl_w = await asyncio.open_connection(rtl_host, rtl_port)",
      "    print(f'[bridge] connected to rtl_tcp {rtl_host}:{rtl_port}', flush=True)",
      "",
      "    async def tcp_to_ws():",
      "        try:",
      "            while True:",
      "                chunk = await rtl_r.read(32768)",
      "                if not chunk:",
      "                    break",
      "                ws_writer.write(ws_encode_frame(chunk, 0x2))",
      "                await ws_writer.drain()",
      "        except Exception:",
      "            pass",
      "",
      "    async def ws_to_tcp():",
      "        try:",
      "            while True:",
      "                opcode, data = await ws_read_frame(ws_reader)",
      "                if opcode == 0x8:",
      "                    break",
      "                if opcode == 0x9:",
      "                    ws_writer.write(ws_encode_frame(data, 0xA))",
      "                    await ws_writer.drain()",
      "                elif opcode == 0x2 and len(data) >= 5:",
      "                    rtl_w.write(data)",
      "                    await rtl_w.drain()",
      "        except Exception:",
      "            pass",
      "",
      "    t1 = asyncio.create_task(tcp_to_ws())",
      "    t2 = asyncio.create_task(ws_to_tcp())",
      "    done, pending = await asyncio.wait({t1, t2}, return_when=asyncio.FIRST_COMPLETED)",
      "    for task in pending:",
      "        task.cancel()",
      "    rtl_w.close()",
      "",
      "",
      "async def handle_hackrf(ws_reader, ws_writer, freq_hz: int, rate_sps: int):",
      "    if not shutil.which('hackrf_transfer'):",
      "        raise RuntimeError('hackrf_transfer not found in PATH')",
      "    state = {'freq': freq_hz, 'rate': rate_sps, 'lna': 24, 'vga': 20, 'proc': None}",
      "    info = json.dumps({'type': 'info', 'protocol': 'json', 'name': 'HackRF Remote', 'fmt': 's8', 'minHz': 1000000, 'maxHz': 6000000000, 'rate': rate_sps}).encode('utf-8')",
      "    ws_writer.write(ws_encode_frame(info, 0x1))",
      "    await ws_writer.drain()",
      "",
      "    async def start_proc():",
      "        if state['proc']:",
      "            try:",
      "                state['proc'].terminate()",
      "                await state['proc'].wait()",
      "            except Exception:",
      "                pass",
      "        cmd = ['hackrf_transfer', '-r', '-', '-f', str(state['freq']), '-s', str(state['rate']), '-l', str(state['lna']), '-g', str(state['vga'])]",
      "        state['proc'] = await asyncio.create_subprocess_exec(*cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)",
      "        return state['proc']",
      "",
      "    stop_ev = asyncio.Event()",
      "",
      "    async def stream_loop():",
      "        while not stop_ev.is_set():",
      "            proc = await start_proc()",
      "            while not stop_ev.is_set():",
      "                chunk = await proc.stdout.read(65536)",
      "                if not chunk:",
      "                    break",
      "                ws_writer.write(ws_encode_frame(chunk, 0x2))",
      "                await ws_writer.drain()",
      "            await asyncio.sleep(0.1)",
      "",
      "    async def ctrl_loop():",
      "        try:",
      "            while True:",
      "                opcode, data = await ws_read_frame(ws_reader)",
      "                if opcode == 0x8:",
      "                    break",
      "                if opcode == 0x1:",
      "                    msg = json.loads(data.decode('utf-8', errors='replace'))",
      "                    if msg.get('type') == 'cmd':",
      "                        c, v = msg.get('cmd'), msg.get('value')",
      "                        if c == 'freq' and isinstance(v, (int, float)):",
      "                            state['freq'] = int(v)",
      "                        elif c == 'rate' and isinstance(v, (int, float)):",
      "                            state['rate'] = int(v)",
      "                        if state['proc']:",
      "                            state['proc'].terminate()",
      "        except Exception:",
      "            pass",
      "        finally:",
      "            stop_ev.set()",
      "            if state['proc']:",
      "                try:",
      "                    state['proc'].terminate()",
      "                except Exception:",
      "                    pass",
      "",
      "    await asyncio.gather(stream_loop(), ctrl_loop(), return_exceptions=True)",
      "",
      "",
      "async def main():",
      "    ap = argparse.ArgumentParser(description='WebSocket <-> rtl_tcp / HackRF bridge for sdr-mesh.app')",
      "    ap.add_argument('--listen', default='0.0.0.0:8765', help='Listen host:port (default 0.0.0.0:8765)')",
      "    ap.add_argument('--rtl', default='127.0.0.1:1234', help='rtl_tcp host:port (default 127.0.0.1:1234)')",
      "    ap.add_argument('--hackrf', action='store_true', help='Stream from hackrf_transfer instead of rtl_tcp')",
      "    ap.add_argument('--freq', type=int, default=100000000, help='Initial HackRF frequency in Hz')",
      "    ap.add_argument('--rate', type=int, default=8000000, help='Initial HackRF sample rate in sps')",
      "    args = ap.parse_args()",
      "    l_host, l_port = args.listen.rsplit(':', 1)",
      "    r_host, r_port = args.rtl.rsplit(':', 1)",
      "",
      "    async def on_client(reader, writer):",
      "        peer = writer.get_extra_info('peername')",
      "        print(f'[bridge] client connected: {peer}', flush=True)",
      "        try:",
      "            if not await ws_handshake(reader, writer):",
      "                return",
      "            if args.hackrf:",
      "                await handle_hackrf(reader, writer, args.freq, args.rate)",
      "            else:",
      "                await handle_rtl_tcp(reader, writer, r_host, int(r_port))",
      "        except Exception as exc:",
      "            print(f'[bridge] client error: {exc}', flush=True)",
      "        finally:",
      "            try:",
      "                writer.close()",
      "                await writer.wait_closed()",
      "            except Exception:",
      "                pass",
      "            print(f'[bridge] client closed: {peer}', flush=True)",
      "",
      "    srv = await asyncio.start_server(on_client, l_host, int(l_port))",
      "    print(f'[bridge] listening on ws://{l_host}:{l_port} -> ' + ('hackrf_transfer' if args.hackrf else f'rtl_tcp://{r_host}:{r_port}'), flush=True)",
      "    async with srv:",
      "        await srv.serve_forever()",
      "",
      "",
      "if __name__ == '__main__':",
      "    try:",
      "        asyncio.run(main())",
      "    except KeyboardInterrupt:",
      "        sys.exit(0)",
      "",
    ].join("\n");
  }

  function downloadBridgeScript() {
    const text = bridgeScriptText();
    const blob = new Blob([text], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rtl_tcp_ws_bridge.py";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { document.body.removeChild(a); } catch (e) {}
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 1000);
    return text;
  }

  function renderPanel(ctx) {
    const dev = ctx && ctx.dev;
    const isRemote = Boolean(dev && dev.remote);
    const connecting = Boolean(ctx && ctx.remoteConnecting);
    const err = (ctx && ctx.remoteError) || "";
    const url = (ctx && ctx.remoteUrl != null ? ctx.remoteUrl : savedUrl());
    const rate = (ctx && ctx.remoteRate) || savedRate();
    const statusText = connecting
      ? "CONNECTING…"
      : isRemote
        ? dev.statusSummary()
        : "DISCONNECTED";
    const statusCls = connecting ? "is-busy" : isRemote ? "is-live" : "";
    const opts = RATE_PRESETS.map((p) =>
      `<option value="${p.hz}"${Number(rate) === p.hz ? " selected" : ""}>${esc(p.label)}</option>`
    ).join("");

    return (
      `<section class="gsr-remote-card" data-remote-sdr-panel>` +
      `<div class="gsr-remote-head">` +
        `<h4 class="gsr-h">REMOTE SDR (rtl_tcp / WEBSOCKET BRIDGE)</h4>` +
        `<span class="gsr-remote-status ${statusCls}" data-remote-sdr-status>${esc(statusText)}</span>` +
      `</div>` +
      `<div class="gsr-remote-grid">` +
        `<label class="gsr-remote-field"><span>WebSocket URL</span>` +
          `<input type="url" class="gsr-input" data-remote-sdr-url value="${esc(url)}" placeholder="ws://192.168.1.50:8765 or wss://my-sdr.example.com" spellcheck="false" autocomplete="off" ${isRemote || connecting ? "disabled" : ""} />` +
        `</label>` +
        `<label class="gsr-remote-field gsr-remote-rate"><span>Sample rate</span>` +
          `<select class="gsr-input" data-remote-sdr-rate ${connecting ? "disabled" : ""}>${opts}</select>` +
        `</label>` +
      `</div>` +
      `<div class="gsr-row gsr-wrap gsr-remote-actions">` +
        `<button type="button" class="gsr-btn ${isRemote ? "" : "gsr-primary"}" data-sdr-act="remote-connect" ${connecting ? "disabled" : ""}>${isRemote ? "DISCONNECT REMOTE" : connecting ? "CONNECTING…" : "CONNECT REMOTE SDR"}</button>` +
        `<button type="button" class="gsr-btn" data-sdr-act="remote-download" title="Download zero-dependency Python 3 rtl_tcp/HackRF WebSocket bridge script">DOWNLOAD BRIDGE SCRIPT (rtl_tcp_ws_bridge.py)</button>` +
      `</div>` +
      (err ? `<p class="gsr-banner gsr-banner-warn" data-remote-sdr-err>${esc(err)}</p>` : "") +
      `<p class="gsr-hint">Stream an RTL-SDR or HackRF from a home PC or Raspberry Pi straight into the waterfall, audio &amp; scanner. Run <code>rtl_tcp -a 127.0.0.1 -p 1234</code> then <code>python3 rtl_tcp_ws_bridge.py --listen 0.0.0.0:8765 --rtl 127.0.0.1:1234</code>.</p>` +
      `</section>`
    );
  }

  const api = {
    RemoteRtlTcpDriver,
    RATE_PRESETS,
    CMD,
    encodeRtlTcpCmd,
    normalizeWsUrl,
    savedUrl,
    saveUrl,
    savedRate,
    saveRate,
    fmtThroughput,
    fmtBytes,
    bridgeScriptText,
    downloadBridgeScript,
    renderPanel,
  };

  root.GsaSdrRemote = api;
  if (root.GsaSdrDriver) {
    root.GsaSdrDriver.RemoteRtlTcpDriver = RemoteRtlTcpDriver;
  }
})(window);
