import express from "express";
import { middlewareLogResponses } from "./middleware/logResponses.js";
import { middlewareMetricsInc } from "./middleware/metricsInc.js";
import { errorMiddleware } from "./middleware/errorHandler.js";
import { apiRouter } from "./routes/api.js";
import { adminRouter } from "./routes/admin.js";

const app = express();
const PORT = 8080;

app.use(middlewareLogResponses);
app.use(middlewareMetricsInc);
app.use(express.json());
app.use("/app", express.static("./src/app"));

app.use("/api", apiRouter);
app.use("/admin", adminRouter);

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
