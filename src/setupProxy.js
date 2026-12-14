const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function setupProxy(app) {
  app.use(
    createProxyMiddleware("/api", {
      target: "http://localhost:4000",
      changeOrigin: true,
    })
  );
  app.use(
    createProxyMiddleware("/socket", {
      target: "http://localhost:4000",
      changeOrigin: true,
      ws: true,
    })
  );
  // Locally stored uploads (priv/static/uploads on the Phoenix side)
  app.use(
    createProxyMiddleware("/uploads", {
      target: "http://localhost:4000",
      changeOrigin: true,
    })
  );
};
