import createSwaggerUI from "swagger-ui-dist/swagger-ui-es-bundle.js";
import "swagger-ui-dist/swagger-ui.css";
import spec from "../../server/openapi.json";
import { getToken } from "../src/auth";

const docs = createSwaggerUI({
  dom_id: "#api-docs",
  spec,
  tryItOutEnabled: true,
  defaultModelsExpandDepth: -1,
  onComplete: () => {
    const token = getToken();
    if (token) docs.preauthorizeApiKey("token", token);
  },
});
