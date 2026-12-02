import passport from "passport";
import passportJWT from "passport-jwt";
import { userRepository } from "@repository";

const JWTStrategy = passportJWT.Strategy;
const ExtractJWT = passportJWT.ExtractJwt;

export function configureJwtStrategy(secret: string): void {
  passport.use(
    new JWTStrategy(
      {
        jwtFromRequest: ExtractJWT.fromAuthHeaderAsBearerToken(),
        secretOrKey: secret,
      },
      (jwtPayload, done) => {
        const user = userRepository.findOne(jwtPayload.storeId);
        if (user) {
          return done(null, user);
        }
        return done(null, false);
      }
    )
  );
}
