import { tiendanubeAuthClient } from "@config";
import { BadRequestException } from "@utils";
import { userRepository } from "@repository";
import { TiendanubeAuthRequest, TiendanubeAuthInterface } from "@features/auth";

class InstallAppService {
  public async install(code: string): Promise<void> {
    if (!code) {
      throw new BadRequestException("The authorization code not found");
    }

    const body: TiendanubeAuthRequest = {
      client_id: process.env.CLIENT_ID as string,
      client_secret: process.env.CLIENT_SECRET as string,
      grant_type: "authorization_code",
      code: code,
    };

    const authenticateResponse = await this.authenticateApp(body);

    if (authenticateResponse.error || !authenticateResponse.access_token) {
      throw new BadRequestException(
        authenticateResponse.error ||
          "The authorization response is missing an access token",
        authenticateResponse.error_description
      );
    }

    // Insert response of Authentication API at db.json file
    userRepository.save(authenticateResponse);
  }

  private async authenticateApp(
    body: TiendanubeAuthRequest
  ): Promise<TiendanubeAuthInterface> {
    return tiendanubeAuthClient.post("/", body);
  }
}

export default new InstallAppService();
