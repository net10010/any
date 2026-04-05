export async function GET(request) {
  const models = [
    {
      id: "gpt-5.4",
      object: "model",
      created: 1712275200,
      owned_by: "anything",
      permission: [],
      root: "gpt-5.4",
      parent: null,
    },
    {
      id: "claude-4.6-sonnet",
      object: "model",
      created: 1712275200,
      owned_by: "anything",
      permission: [],
      root: "claude-4.6-sonnet",
      parent: null,
    },
    {
      id: "claude-4.6-opus",
      object: "model",
      created: 1712275200,
      owned_by: "anything",
      permission: [],
      root: "claude-4.6-opus",
      parent: null,
    },
    {
      id: "gemini-3.1-pro",
      object: "model",
      created: 1712275200,
      owned_by: "anything",
      permission: [],
      root: "gemini-3.1-pro",
      parent: null,
    },
  ];

  return new Response(
    JSON.stringify({
      object: "list",
      data: models,
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    },
  );
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
