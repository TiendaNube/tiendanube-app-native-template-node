import fs from "fs";
import path from "path";
import low from "lowdb";
import FileSync from "lowdb/adapters/FileSync";
import { TiendanubeAuthInterface } from "@features/auth";
import { HttpErrorException, encryptToken, decryptToken, isEncryptedToken } from "@utils";

/**
 * this repository is temporary, please use real database to production mode
 */

interface IDatabase {
  credentials: TiendanubeAuthInterface[];
}

const databasePath = path.resolve("db.json");
fs.closeSync(fs.openSync(databasePath, "a", 0o600));
fs.chmodSync(databasePath, 0o600);
const adapter = new FileSync<IDatabase>(databasePath);
const database = low(adapter);
database.defaults({ credentials: [] }).write();
const tokenContext = (user_id?: number) => `tiendanube:${user_id}`;

const toStoredCredential = (
  { access_token, token_type, scope, user_id }: TiendanubeAuthInterface
): TiendanubeAuthInterface => ({
  access_token: typeof access_token === "string" && !isEncryptedToken(access_token)
    ? encryptToken(access_token, tokenContext(user_id))
    : access_token,
  token_type,
  scope,
  user_id,
});

class UserRepository {
  encryptLegacyCredentials() {
    const credentials = database.get("credentials").value() ?? [];
    const stored = credentials.map(toStoredCredential);
    if (JSON.stringify(stored) === JSON.stringify(credentials)) return;
    database.set("credentials", stored).write();
  }

  save(credential: TiendanubeAuthInterface) {
    if (typeof credential.access_token !== "string" || isEncryptedToken(credential.access_token)) {
      throw new HttpErrorException("Invalid access token").setStatusCode(400);
    }
    this.createOrUpdate(toStoredCredential(credential));
  }

  findOne(user_id: number) {
    const credentials = database.get("credentials").value();
    const store = this.findValueFromProperty<TiendanubeAuthInterface, number>(
      "user_id",
      credentials,
      user_id
    );

    let access_token: string | undefined;
    try {
      access_token = store && decryptToken(store.access_token as string, tokenContext(store.user_id));
    } catch {
      access_token = undefined;
    }

    if (!store || !access_token) {
      throw new HttpErrorException(
        "Read our documentation on how to authenticate your app"
      ).setStatusCode(404);
    }

    return { ...store, access_token };
  }

  private createOrUpdate(data: TiendanubeAuthInterface) {
    const credentials = database.get("credentials").value() ?? [];
    const hasCredentials = this.findValueFromProperty<TiendanubeAuthInterface>(
      "user_id",
      credentials,
      data.user_id
    );

    if (hasCredentials) {
      const index = credentials.findIndex(
        (credential) => credential.user_id === data.user_id
      );
      credentials.splice(index, 1, data);
    } else {
      credentials?.push(data);
    }
    database.set("credentials", credentials).write();
  }

  private findValueFromProperty<T, K = any>(
    property: string,
    list: T[],
    value: K
  ): T | undefined {
    const findValue = list?.find(
      (values) => (values as any)[property] === Number(value)
    );
    return findValue;
  }
}

export default new UserRepository();
