class Host {
  ip;
  port;

  constructor(ip, port) {
    this.ip = ip;
    this.port = port;
  }

  static of(obj) {
    return Object.assign(new Host(), obj);
  }
}

module.exports = Host;
