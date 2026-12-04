import { NextFunction, Request, Response } from "express";
import { StatusCode } from "@utils";
import { InstallAppService } from "@features/auth";

class AuthenticationController {
  async install(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      res.set("Cache-Control", "no-store");
      await InstallAppService.install(req.query.code as string);
      return res.status(StatusCode.OK).json({ installed: true });
    } catch (e) {
      return next(e);
    }
  }
}

export default new AuthenticationController();
