declare module "swagger-ui-dist/swagger-ui-es-bundle.js" {
  import type { SwaggerConfigs } from "swagger-ui-dist";

  type SwaggerUI = { preauthorizeApiKey: (scheme: string, token: string) => void };

  export default function createSwaggerUI(config: SwaggerConfigs): SwaggerUI;
}
