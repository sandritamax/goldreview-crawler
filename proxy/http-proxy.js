const httpProxy = require("http-proxy")

httpProxy.createProxyServer({
  target: {
    host: 'localhost',
    port: 9222
  },
  ws: true,
})
.listen(9220);