/**
 * OpenAI-Compatible Chat Completions API
 * 完整支持 OpenAI 格式，包括工具调用、思考模式、流式/非流式响应
 * 支持模型: gpt-5.4, claude-4.6-sonnet, claude-4.6-opus, gemini-3.1-pro
 */

const MODEL_MAP = {
  "gpt-5.4": "/integrations/chat-gpt/conversationgpt4",
  "claude-4.6-sonnet": "/integrations/anthropic-claude-sonnet-4-5/",
  "claude-4.6-opus": "/integrations/anthropic-claude-opus-4-6/",
  "gemini-3.1-pro": "/integrations/google-gemini-3-0-pro/",
};

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function POST(request) {
  const requestId = Math.random().toString(36).substring(7);
  console.log(
    `[${requestId}] Incoming Request: ${request.method} ${request.url}`,
  );

  // 1. Bearer Token Auth (Format Only)
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return createErrorResponse("Invalid or missing Bearer token", 401);
  }

  try {
    const body = await request.json();
    const {
      model,
      messages,
      stream = false,
      temperature,
      max_tokens,
      top_p,
      frequency_penalty,
      presence_penalty,
      stop,
      tools,
      tool_choice,
      response_format,
      n,
    } = body;

    console.log(
      `[${requestId}] Model: ${model}, Stream: ${stream}, Tools: ${tools ? tools.length : 0}`,
    );

    // 2. Model Mapping
    const internalPath = MODEL_MAP[model];
    if (!internalPath) {
      return createErrorResponse(`Model '${model}' not found`, 404);
    }

    // 3. Build request payload with all OpenAI parameters
    const integrationPayload = {
      messages,
      ...(temperature !== undefined && { temperature }),
      ...(max_tokens !== undefined && { max_tokens }),
      ...(top_p !== undefined && { top_p }),
      ...(frequency_penalty !== undefined && { frequency_penalty }),
      ...(presence_penalty !== undefined && { presence_penalty }),
      ...(stop !== undefined && { stop }),
      ...(tools !== undefined && { tools }),
      ...(tool_choice !== undefined && { tool_choice }),
      ...(response_format !== undefined && { response_format }),
      ...(n !== undefined && { n }),
    };

    // 4. Call Internal Integration
    const response = await fetch(internalPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(integrationPayload),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error(
        `[${requestId}] Integration Error: ${response.status} ${errorData}`,
      );
      return createErrorResponse(
        `Integration error: ${response.statusText}`,
        response.status,
      );
    }

    const data = await response.json();
    console.log(`[${requestId}] Integration response success`);

    // Extract message data from choices[0]
    const choice = data.choices?.[0];
    const assistantMessage = choice?.message || {};
    const fullContent = assistantMessage.content || "";
    const toolCalls = assistantMessage.tool_calls || null;
    const finishReason = choice?.finish_reason || "stop";

    // 5. Handle Response based on stream flag
    if (!stream) {
      // Non-streaming: Return full OpenAI format
      const responseMessage = {
        role: "assistant",
        content: fullContent,
      };

      // Add tool_calls if present
      if (toolCalls) {
        responseMessage.tool_calls = toolCalls;
      }

      return createJsonResponse({
        id: `chatcmpl-${requestId}`,
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model: model,
        choices: [
          {
            index: 0,
            message: responseMessage,
            finish_reason: finishReason,
          },
        ],
        usage: data.usage || {
          prompt_tokens: 0,
          completion_tokens: 0,
          total_tokens: 0,
        },
      });
    } else {
      // Streaming Fallback: Simulate SSE chunks with tool_calls support
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const timestamp = Math.floor(Date.now() / 1000);
          const chunkId = `chatcmpl-${requestId}`;

          // Send first chunk with role
          const firstChunk = {
            id: chunkId,
            object: "chat.completion.chunk",
            created: timestamp,
            model: model,
            choices: [
              {
                index: 0,
                delta: { role: "assistant" },
                finish_reason: null,
              },
            ],
          };
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(firstChunk)}\n\n`),
          );

          // If there are tool_calls, send them in chunks
          if (toolCalls && toolCalls.length > 0) {
            for (let i = 0; i < toolCalls.length; i++) {
              const toolCall = toolCalls[i];
              const toolChunk = {
                id: chunkId,
                object: "chat.completion.chunk",
                created: timestamp,
                model: model,
                choices: [
                  {
                    index: 0,
                    delta: {
                      tool_calls: [
                        {
                          index: i,
                          id: toolCall.id,
                          type: toolCall.type,
                          function: {
                            name: toolCall.function.name,
                            arguments: toolCall.function.arguments,
                          },
                        },
                      ],
                    },
                    finish_reason: null,
                  },
                ],
              };
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify(toolChunk)}\n\n`),
              );
            }
          }

          // Split content into chunks if present
          if (fullContent) {
            const segments = fullContent.match(/.{1,10}/g) || [fullContent];

            for (const segment of segments) {
              const chunk = {
                id: chunkId,
                object: "chat.completion.chunk",
                created: timestamp,
                model: model,
                choices: [
                  {
                    index: 0,
                    delta: { content: segment },
                    finish_reason: null,
                  },
                ],
              };
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`),
              );
            }
          }

          // Final chunk with finish_reason
          const finalChunk = {
            id: chunkId,
            object: "chat.completion.chunk",
            created: timestamp,
            model: model,
            choices: [
              {
                index: 0,
                delta: {},
                finish_reason: finishReason,
              },
            ],
          };
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(finalChunk)}\n\n`),
          );
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
  } catch (error) {
    console.error(`[${requestId}] Internal Error: ${error.message}`);
    return createErrorResponse(error.message, 500);
  }
}

// Helper Functions
function createJsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function createErrorResponse(message, status) {
  return createJsonResponse(
    {
      error: {
        message,
        type: "invalid_request_error",
        param: null,
        code: status,
      },
    },
    status,
  );
}
