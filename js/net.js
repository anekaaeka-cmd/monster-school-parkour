// Minimal MQTT v3.1.1 over Secure WebSocket client (QoS 0 only, no retained messages).
// Used by the private co-op rooms in Monster School Infinite Parkour. No external CDN needed.

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt'
];

function encodeLength(len) {
  const out = [];
  do {
    let d = len % 128;
    len = Math.floor(len / 128);
    if (len > 0) d |= 0x80;
    out.push(d);
  } while (len > 0);
  return out;
}

function strBytes(s) {
  const b = new TextEncoder().encode(s);
  return [(b.length >> 8) & 0xff, b.length & 0xff, ...b];
}

function packet(header, body) {
  return new Uint8Array([header, ...encodeLength(body.length), ...body]);
}

export class MqttClient {
  constructor(opts = {}) {
    this.brokers = opts.brokers || BROKERS.slice();
    this.clientId = opts.clientId || ('msp' + Math.random().toString(36).slice(2, 12));
    this.onMessage = opts.onMessage || (() => {});
    this.onStatus = opts.onStatus || (() => {});
    this.ws = null;
    this.connected = false;
    this.closed = false;
    this.subs = new Set();
    this.brokerIdx = 0;
    this.buf = new Uint8Array(0);
    this.pingTimer = null;
    this.lastRx = 0;
    this.connectTimer = null;
    this.retryTimer = null;
    this.attempt = 0;
  }

  connect() {
    this.closed = false;
    this._open();
  }

  _open() {
    if (this.closed) return;
    const url = this.brokers[this.brokerIdx % this.brokers.length];
    this.onStatus('connecting', url);
    let ws;
    try {
      ws = new WebSocket(url, ['mqtt']);
    } catch (e) {
      this._retry();
      return;
    }
    this.ws = ws;
    ws.binaryType = 'arraybuffer';
    this.buf = new Uint8Array(0);
    let opened = false;
    this.connectTimer = setTimeout(() => {
      if (!opened && this.ws === ws) { try { ws.close(); } catch (e) {} }
    }, 7000);
    ws.onopen = () => {
      opened = true;
      const vh = [...strBytes('MQTT'), 4, 0x02, 0, 30];
      const pl = strBytes(this.clientId);
      try { ws.send(packet(0x10, [...vh, ...pl])); } catch (e) {}
    };
    ws.onmessage = (ev) => this._onData(ev.data, ws);
    ws.onerror = () => {};
    ws.onclose = () => {
      if (this.ws !== ws) return;
      clearTimeout(this.connectTimer);
      const was = this.connected;
      this.connected = false;
      this._stopPing();
      if (!this.closed) {
        this.onStatus('disconnected');
        this._retry(was);
      }
    };
  }

  _retry(wasConnected) {
    if (this.closed) return;
    this.brokerIdx++;
    this.attempt++;
    const delay = wasConnected ? 600 : Math.min(4000, 500 * this.attempt);
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this._open(), delay);
  }

  _onData(data, ws) {
    if (this.ws !== ws) return;
    this.lastRx = Date.now();
    const chunk = new Uint8Array(data);
    const merged = new Uint8Array(this.buf.length + chunk.length);
    merged.set(this.buf, 0); merged.set(chunk, this.buf.length);
    let off = 0;
    while (off < merged.length) {
      // parse remaining length
      let mult = 1, len = 0, i = off + 1, b, ok = true;
      do {
        if (i >= merged.length) { ok = false; break; }
        b = merged[i++];
        len += (b & 0x7f) * mult;
        mult *= 128;
        if (mult > 128 * 128 * 128 * 128) { ok = false; break; }
      } while (b & 0x80);
      if (!ok) break;
      if (i + len > merged.length) break;
      this._handle(merged[off] >> 4, merged[off] & 0x0f, merged.subarray(i, i + len));
      off = i + len;
    }
    this.buf = merged.subarray(off);
  }

  _handle(type, flags, body) {
    if (type === 2) { // CONNACK
      clearTimeout(this.connectTimer);
      if (body.length >= 2 && body[1] === 0) {
        this.connected = true;
        this.attempt = 0;
        for (const t of this.subs) this._sendSub(t);
        this._startPing();
        this.onStatus('connected', this.brokers[this.brokerIdx % this.brokers.length]);
      } else {
        try { this.ws.close(); } catch (e) {}
      }
    } else if (type === 3) { // PUBLISH (QoS 0 expected)
      const qos = (flags >> 1) & 3;
      if (body.length < 2) return;
      const tl = (body[0] << 8) | body[1];
      const topic = new TextDecoder().decode(body.subarray(2, 2 + tl));
      let p = 2 + tl;
      if (qos > 0) p += 2;
      const payload = new TextDecoder().decode(body.subarray(p));
      try { this.onMessage(topic, payload); } catch (e) { console.warn('mqtt msg', e); }
    }
    // SUBACK (9), PINGRESP (13): nothing to do
  }

  _sendSub(topic) {
    if (!this.ws || this.ws.readyState !== 1) return;
    const pid = [0, (Math.floor(Math.random() * 250) + 1)];
    try { this.ws.send(packet(0x82, [...pid, ...strBytes(topic), 0])); } catch (e) {}
  }

  subscribe(topic) {
    this.subs.add(topic);
    if (this.connected) this._sendSub(topic);
  }

  // Always retain = false: nothing is ever stored on the broker.
  publish(topic, text) {
    if (!this.connected || !this.ws || this.ws.readyState !== 1) return false;
    const body = [...strBytes(topic), ...new TextEncoder().encode(text)];
    try { this.ws.send(packet(0x30, body)); return true; } catch (e) { return false; }
  }

  _startPing() {
    this._stopPing();
    this.pingTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== 1) return;
      if (Date.now() - this.lastRx > 75000) { try { this.ws.close(); } catch (e) {} return; }
      try { this.ws.send(new Uint8Array([0xc0, 0])); } catch (e) {}
    }, 20000);
  }

  _stopPing() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
  }

  close() {
    this.closed = true;
    clearTimeout(this.retryTimer);
    clearTimeout(this.connectTimer);
    this._stopPing();
    const ws = this.ws;
    this.connected = false;
    if (ws) {
      try { if (ws.readyState === 1) ws.send(new Uint8Array([0xe0, 0])); } catch (e) {}
      try { ws.close(); } catch (e) {}
    }
    this.ws = null;
  }
}
