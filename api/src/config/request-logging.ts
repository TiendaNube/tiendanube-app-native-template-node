import morgan from "morgan";
import type { Request, Response } from "express";

morgan.token<Request, Response>("request-path", (req) => req.path);

export const requestLogFormat =
  ":method :request-path :status :res[content-length] - :response-time ms";
