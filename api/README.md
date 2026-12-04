# Nuvemshop react api template for Integrated Apps

## Introduction

This API serves as an example and provides a solution for application authentication and efficient product management within a Nuvemshop/Tiendanube store.

With this API, developers can authenticate their applications and store credentials encrypted in the `db.json` file. It allows various operations such as randomly inserting new products, deleting existing products, and retrieving the total product count. This API exemplifies seamless integration and robust product management capabilities.

By using this product management API, developers gain insights into Nuvemshop/Tiendanube ecommerce solutions, empowering them to build scalable custom applications for the platform.

Explore the features, endpoints, and usage examples provided in this [link](https://dev.nuvemshop.com.br/en/docs/getting-started#nuvemshop-api) to unlock the full potential of the Product Management API for effective product management in Nuvemshop/Tiendanube stores.

## Configuring environment variables

To successfully integrate with our apis, it is necessary to make some settings in the `.env` environment variables file, for this it is necessary to rename the `.env.example` file to `.env` in the root of the `api` folder.

It is also necessary to prepare our local database for this and rename the `db.example.json` file to `db.json` in the root of the `api` folder.

```bash
# Port where the backend will run
PORT=8000

# for latam https://www.tiendanube.com/apps/authorize/token
# for BR https://www.nuvemshop.com.br/apps/authorize/token
TIENDANUBE_AUTENTICATION_URL=https://www.tiendanube.com/apps/authorize/token

# for latam https://api.tiendanube.com/v1
# for br https://api.nuvemshop.com.br/v1
TIENDANUBE_API_URL=https://api.nuvemshop.com.br/v1

# App settings
# You client secret for app
CLIENT_SECRET=

# You app id
CLIENT_ID=

# Your Partners Portal account email
CLIENT_EMAIL=

# Set this to the app client secret from the Partner Portal.
SECRET_KEY=

# Encrypts OAuth tokens stored in db.json
TOKEN_ENCRYPTION_KEY=<64-hex-characters>
```
The API checks the required variables before listening. For an isolated local test store using Developer Mode, explicitly set `NODE_ENV=development` and `SECRET_KEY=THE_SECRET`. For shared or deployed environments, use the app client secret.

## Authentication

To authenticate your app exclusively through the API Template, regardless of the Frontend Template, you need to make a modification to your app's redirect URL in the Partner Portal to the API URL and then install it from a store .

1. Access the application details page in the Partner Portal.
   ![App details](./docs/my-new-app.png "App details")

2. Navigate to the basic data edit card.
   ![App basic data](./docs/card-basic-data.png "App basic data")

3. You will find the card dedicated to your app URLs.
4. Change the "Redirect URL after installation" field to the address where your API is running, along with the path `/auth/install`, for example: http://localhost:8000/auth/install.
5. The API must be started (with yarn start:api). As indicated in the [documentation](../README.md#running-the-api).
6. Complete the installation process of the App in the Store:
   - Goes to https://www.tiendanube.com/apps/{your_app_id}/authorize?state=csrf-code
   - User accepts.

This will ensure that when the authentication process is triggered, the app will be redirected to the designated URL, including the necessary `code` query string. The `code` parameter is essential for constructing the body of the POST request to the `https://www.tiendanube.com/apps/authorize/token` authentication API. The server saves the exchanged credentials in the repository. The installation callback returns HTTP 200 with `{"installed": true}` and `Cache-Control: no-store`.

## Limitations and Considerations

- The development-only `db.json` file stores credentials by store ID, with access tokens encrypted with AES-256-GCM using `TOKEN_ENCRYPTION_KEY`, and is created with `0600` permissions. Generate the key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and keep it outside the repository; the API refuses to start without it, and rotating it requires stores to install the app again. Plaintext credentials saved by earlier versions are encrypted in place when the API starts; old copies or backups of the file still hold plaintext tokens, so delete them and revoke those tokens if the file may have been exposed. When the installation process is repeated, the old object is replaced by the new one. Use a protected credential database in production.
- It is necessary to rename the `.env-example` file to `.env` and configure the environment variables with the requested values; otherwise, it will not work.
- If you don't change the redirect URL in the Partners Portal to the port where the project is running, it won't be possible to authenticate the app or access the Product API.
- For the Product API to work, the app must have `Write products` permission. [Learn more about permissions](https://dev.nuvemshop.com.br/en/docs/developer-tools/nuvemshop-api#accessing-the-product-api).
- It's not possible to access localhost externally with the URL through the browser because it's waiting for authentication between the frontend and backend. Only allow it to be accessible through the Admin. For this reason it is important to have 'Developer Mode' activated in the test store. More information about this mode: [documentation](https://dev.nuvemshop.com.br/en/docs/applications/native#developer-mode).

## References and Additional Resources

- [Authentication](https://dev.nuvemshop.com.br/en/docs/applications/authentication)
- [Nuvemshop/Tiendanube API - Product](https://dev.nuvemshop.com.br/en/docs/developer-tools/nuvemshop-api#accessing-the-product-api)
- If you have any questions or need further assistance, please don't hesitate to reach out to us through the Help section of the Partners Portal.
