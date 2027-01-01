import { SITE_DESCRIPTION, SITE_NAME } from "@/config/site";

const ERROR_CONTENT = {
  "application/json": { schema: { $ref: "#/components/schemas/Error" } },
};

const errorResponse = (description: string) => ({
  description,
  content: ERROR_CONTENT,
});

export const OPENAPI_SPEC = {
  openapi: "3.1.0",
  info: {
    title: `${SITE_NAME} API`,
    version: "1.1",
    description: `${SITE_DESCRIPTION} Mood curation and playlist conversion run as Next.js Server Actions and are not part of this HTTP API.`,
    contact: { name: "Tanish Poddar", url: "https://tanisheesh.in" },
  },
  servers: [{ url: "/", description: "Current deployment" }],
  components: {
    securitySchemes: {
      SpotifySession: {
        type: "apiKey",
        in: "cookie",
        name: "moodify_sp_user_token",
        description:
          "httpOnly cookie that /api/spotify/callback sets after the Spotify sign-in.",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: { type: "string", description: "Stable error code" },
          message: { type: "string", description: "Text for the visitor" },
        },
        required: ["error", "message"],
      },
      Health: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["ok", "degraded"] },
          service: { type: "string" },
          uptimeSeconds: { type: "integer" },
          timestamp: { type: "string", format: "date-time" },
          checks: {
            type: "object",
            additionalProperties: { type: "string", enum: ["ok", "error"] },
          },
        },
        required: ["status", "service", "uptimeSeconds", "timestamp", "checks"],
      },
    },
  },
  tags: [
    { name: "Health", description: "Runtime status" },
    { name: "Spotify", description: "Sign-in and playlist export" },
  ],
  paths: {
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Service health status",
        description:
          "Returns the uptime and whether the Groq and Spotify credentials are configured. It does not call either service.",
        responses: Object.fromEntries(
          [
            ["200", "Everything is configured"],
            ["503", "At least one check failed"],
          ].map(([status, description]) => [
            status,
            {
              description,
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Health" },
                },
              },
            },
          ]),
        ),
      },
    },
    "/api/spotify/login": {
      get: {
        tags: ["Spotify"],
        summary: "Start the Spotify sign-in",
        description:
          "Open this in a popup window. It stores a single-use OAuth state cookie and redirects to Spotify.",
        responses: {
          "307": { description: "Redirect to accounts.spotify.com" },
          "500": { description: "HTML page: sign-in is not configured" },
        },
      },
    },
    "/api/spotify/callback": {
      get: {
        tags: ["Spotify"],
        summary: "Finish the Spotify sign-in",
        description:
          "Spotify redirects here. The HTML page reports the result to its opener with postMessage, limited to its own origin, and closes itself.",
        parameters: ["state", "code", "error"].map((name) => ({
          name,
          in: "query",
          required: name === "state",
          schema: { type: "string" },
        })),
        responses: {
          "200": { description: "Signed in, or cancelled by the visitor" },
          "400": { description: "The OAuth state is missing or wrong" },
          "500": { description: "Sign-in is not configured" },
          "502": { description: "Spotify refused the code or timed out" },
        },
      },
    },
    "/api/spotify/create-playlist": {
      post: {
        tags: ["Spotify"],
        summary: "Create a private playlist",
        description:
          "Creates a private playlist in the signed-in account. Limited to 10 requests per minute for each client on one server instance.",
        security: [{ SpotifySession: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: {
                    type: "string",
                    description: "Cut at 100 characters",
                  },
                  description: {
                    type: "string",
                    description: "Cut at 300 characters",
                  },
                  uris: {
                    type: "array",
                    minItems: 1,
                    maxItems: 100,
                    items: {
                      type: "string",
                      pattern: "^spotify:track:[A-Za-z0-9]{22}$",
                    },
                  },
                },
                required: ["uris"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Playlist created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", const: true },
                    playlistId: { type: "string" },
                    playlistUrl: { type: "string", format: "uri" },
                  },
                  required: ["success", "playlistId", "playlistUrl"],
                },
              },
            },
          },
          "400": errorResponse("INVALID_BODY or NO_TRACKS"),
          "401": errorResponse("NOT_AUTHENTICATED"),
          "403": errorResponse("SPOTIFY_FORBIDDEN"),
          "429": errorResponse("RATE_LIMITED"),
          "502": errorResponse(
            "CREATE_FAILED, ADD_TRACKS_FAILED, or SPOTIFY_UNAVAILABLE",
          ),
        },
      },
    },
  },
};
