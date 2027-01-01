import { SITE_NAME, SITE_URL } from "@/config/site";
import { OPENAPI_SPEC } from "@/lib/openapi-spec";

// Pinned and integrity-checked: the browser refuses a changed CDN file.
const SCALAR_URL =
  "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.89.0/dist/browser/standalone.js";
const SCALAR_INTEGRITY =
  "sha384-xe2T/vWpnA8/GyHv6E94/qAF/Ajwj9UzVI2Q5fRon0voFzu5RRIIc+3+XDsFp5zB";

const ENDPOINTS = Object.entries(OPENAPI_SPEC.paths)
  .flatMap(([path, methods]) =>
    Object.entries(methods).map(
      ([method, operation]) =>
        `<h2>${method.toUpperCase()} ${path}</h2><p>${operation.description}</p>`,
    ),
  )
  .join("\n      ");

const HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Docs | ${SITE_NAME}</title>
    <meta name="description" content="Interactive reference for the Moodify HTTP API: service health, the Spotify sign-in, and the endpoint that exports matched tracks as a private playlist." />
    <link rel="canonical" href="${SITE_URL}/api-docs" />
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  </head>
  <body>
    <noscript>
      <h1>${SITE_NAME} API</h1>
      ${ENDPOINTS}
      <p><a href="/api/openapi.json">OpenAPI description</a> · <a href="/">Home</a></p>
    </noscript>
    <script
      id="api-reference"
      data-url="/api/openapi.json"
      data-configuration='{"theme":"default","darkMode":true,"layout":"modern"}'
    ></script>
    <script src="${SCALAR_URL}" integrity="${SCALAR_INTEGRITY}" crossorigin="anonymous"></script>
  </body>
</html>`;

export function GET() {
  return new Response(HTML, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
