import express from "express";
import cors from "cors";
import morgan from "morgan";
import { validateEnvironment } from "./config/environment";
// @ts-ignore
import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.resolve(".env"),
});

const jwtSecret = validateEnvironment(process.env);

import { AppRoutes } from "@config";
import { errorHandlingMiddleware } from "@middlewares";
import { configureJwtStrategy } from "./utils/passaport-strategy";

configureJwtStrategy(jwtSecret);

const port = process.env.PORT || 7200;
const app = express();

app.use(
  morgan(":method :url :status :res[content-length] - :response-time ms")
);
app.use(cors());
app.use(AppRoutes);
app.use(errorHandlingMiddleware);
app.listen(port, () => {
  console.log(`Server started on port ${port}`);
});
