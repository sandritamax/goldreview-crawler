const express = require("express");
const serverless = require("serverless-http");
const { executeCrawler } = require("../services/api-services");
const { config } = require("../../common/config/config");

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.post("/start", async (req, res) => {
  const result = await executeCrawler(req.body);
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify({ message: "started", result: result }));
});

if (process.env.AWS_LAMBDA_FUNCTION_VERSION) {
  const handler = serverless(app);
  module.exports.handler = async (event, context) => {
    await config(context);
    return handler(event, context);
  };
} else {
  app.listen(3000, () => {
    console.log(`Server is listening on port 3000.`);
  });
  module.exports = app;
}
