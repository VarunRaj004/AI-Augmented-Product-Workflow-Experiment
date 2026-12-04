// Served at /docs via swagger-ui-express. Kept as a plain object rather
// than a .yaml file, so there's no extra parser dependency for something
// this small.
export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "AI Product Workflow",
    version: "0.1.0",
    description:
      "Turns a one-line product idea into ideation, a PRD, and a task breakdown through a chained LLM pipeline (mocked by default).",
  },
  paths: {
    "/workflows": {
      post: {
        summary: "Run the pipeline on a new idea (ideation -> PRD -> tasks)",
        security: [{ apiKey: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["idea"],
                properties: { idea: { type: "string", minLength: 3, maxLength: 500 } },
              },
            },
          },
        },
        responses: {
          "201": { description: "Run completed" },
          "400": { description: "Invalid request body" },
          "429": { description: "Rate limit exceeded" },
          "502": { description: "A pipeline stage failed — see the returned run record" },
        },
      },
      get: {
        summary: "List past runs (newest first, cursor-paginated)",
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", maximum: 50 } },
          { name: "cursor", in: "query", schema: { type: "string", format: "uuid" } },
        ],
        responses: { "200": { description: "A page of runs" } },
      },
    },
    "/workflows/{id}": {
      get: {
        summary: "Get one run's full detail",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "The run record" }, "404": { description: "Not found" } },
      },
    },
    "/health": { get: { summary: "Liveness probe", responses: { "200": { description: "ok" } } } },
    "/ready": {
      get: { summary: "Readiness probe", responses: { "200": { description: "ready" }, "503": { description: "not ready" } } },
    },
  },
  components: {
    securitySchemes: { apiKey: { type: "apiKey", in: "header", name: "X-API-Key" } },
  },
};
