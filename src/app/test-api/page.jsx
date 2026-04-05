"use client";

import { useState } from "react";

export default function TestAPIPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const addResult = (test, result, success = true) => {
    setResults((prev) => [
      ...prev,
      {
        test,
        result: JSON.stringify(result, null, 2),
        success,
        time: new Date().toLocaleTimeString(),
      },
    ]);
  };

  // 测试 1: 获取模型列表
  const testModels = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/models", {
        headers: {
          Authorization: "Bearer test-key-12345",
        },
      });
      const data = await response.json();
      addResult("GET /api/v1/models", data, response.ok);
    } catch (error) {
      addResult("GET /api/v1/models", { error: error.message }, false);
    }
    setLoading(false);
  };

  // 测试 2: 非流式对话 - GPT-5.4
  const testNonStreamGPT = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-key-12345",
        },
        body: JSON.stringify({
          model: "gpt-5.4",
          messages: [{ role: "user", content: "用一句话介绍人工智能" }],
          stream: false,
        }),
      });
      const data = await response.json();
      addResult("非流式 - GPT-5.4", data, response.ok);
    } catch (error) {
      addResult("非流式 - GPT-5.4", { error: error.message }, false);
    }
    setLoading(false);
  };

  // 测试 3: 非流式对话 - Claude 4.6 Sonnet
  const testNonStreamClaude = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-key-12345",
        },
        body: JSON.stringify({
          model: "claude-4.6-sonnet",
          messages: [{ role: "user", content: "写一首关于春天的诗" }],
          stream: false,
          temperature: 0.7,
        }),
      });
      const data = await response.json();
      addResult("非流式 - Claude 4.6 Sonnet", data, response.ok);
    } catch (error) {
      addResult("非流式 - Claude 4.6 Sonnet", { error: error.message }, false);
    }
    setLoading(false);
  };

  // 测试 4: 流式对话 - Gemini 3.1 Pro
  const testStreamGemini = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-key-12345",
        },
        body: JSON.stringify({
          model: "gemini-3.1-pro",
          messages: [{ role: "user", content: "解释量子计算的基本原理" }],
          stream: true,
        }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";
      let chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n").filter((line) => line.trim());

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") {
              chunks.push("[DONE]");
              continue;
            }
            try {
              const parsed = JSON.parse(data);
              chunks.push(parsed);
              if (parsed.choices?.[0]?.delta?.content) {
                fullResponse += parsed.choices[0].delta.content;
              }
            } catch (e) {
              console.error("Parse error:", e);
            }
          }
        }
      }

      addResult("流式 - Gemini 3.1 Pro", {
        fullResponse,
        totalChunks: chunks.length,
        firstChunk: chunks[0],
        lastChunk: chunks[chunks.length - 1],
      });
    } catch (error) {
      addResult("流式 - Gemini 3.1 Pro", { error: error.message }, false);
    }
    setLoading(false);
  };

  // 测试 5: 工具调用测试
  const testToolCalling = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-key-12345",
        },
        body: JSON.stringify({
          model: "gpt-5.4",
          messages: [
            {
              role: "user",
              content: "今天北京的天气怎么样？",
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "get_weather",
                description: "获取指定城市的天气信息",
                parameters: {
                  type: "object",
                  properties: {
                    city: {
                      type: "string",
                      description: "城市名称",
                    },
                  },
                  required: ["city"],
                },
              },
            },
          ],
          tool_choice: "auto",
          stream: false,
        }),
      });
      const data = await response.json();
      addResult("工具调用 - GPT-5.4", data, response.ok);
    } catch (error) {
      addResult("工具调用 - GPT-5.4", { error: error.message }, false);
    }
    setLoading(false);
  };

  // 测试 6: Claude Opus 4.6
  const testClaudeOpus = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-key-12345",
        },
        body: JSON.stringify({
          model: "claude-4.6-opus",
          messages: [{ role: "user", content: "解释相对论的基本概念" }],
          stream: false,
          max_tokens: 500,
        }),
      });
      const data = await response.json();
      addResult("非流式 - Claude 4.6 Opus", data, response.ok);
    } catch (error) {
      addResult("非流式 - Claude 4.6 Opus", { error: error.message }, false);
    }
    setLoading(false);
  };

  const clearResults = () => setResults([]);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F8FAFC" }}>
      <div
        style={{ maxWidth: "1400px", margin: "0 auto", padding: "40px 20px" }}
      >
        {/* Header */}
        <div style={{ marginBottom: "32px" }}>
          <h1
            style={{
              fontSize: "32px",
              fontWeight: "400",
              color: "#020617",
              letterSpacing: "-0.02em",
              marginBottom: "8px",
            }}
          >
            OpenAI API 兼容性测试
          </h1>
          <p style={{ fontSize: "14px", color: "#64748B" }}>
            测试 /api/v1 端点的完整功能：模型列表、流式/非流式对话、工具调用
          </p>
        </div>

        {/* Test Buttons */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "12px",
            marginBottom: "32px",
          }}
        >
          <button
            onClick={testModels}
            disabled={loading}
            style={{
              padding: "12px 20px",
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: "500",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            测试模型列表
          </button>

          <button
            onClick={testNonStreamGPT}
            disabled={loading}
            style={{
              padding: "12px 20px",
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: "500",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            GPT-5.4 非流式
          </button>

          <button
            onClick={testNonStreamClaude}
            disabled={loading}
            style={{
              padding: "12px 20px",
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: "500",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            Claude Sonnet 非流式
          </button>

          <button
            onClick={testClaudeOpus}
            disabled={loading}
            style={{
              padding: "12px 20px",
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: "500",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            Claude Opus 非流式
          </button>

          <button
            onClick={testStreamGemini}
            disabled={loading}
            style={{
              padding: "12px 20px",
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: "500",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            Gemini 流式
          </button>

          <button
            onClick={testToolCalling}
            disabled={loading}
            style={{
              padding: "12px 20px",
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: "500",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            工具调用测试
          </button>

          <button
            onClick={clearResults}
            style={{
              padding: "12px 20px",
              backgroundColor: "#F1F5F9",
              color: "#0F172A",
              border: "1px solid #E2E8F0",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: "500",
              cursor: "pointer",
            }}
          >
            清空结果
          </button>
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div
            style={{
              padding: "16px",
              backgroundColor: "#FEF3C7",
              color: "#92400E",
              borderRadius: "6px",
              marginBottom: "24px",
              fontSize: "14px",
            }}
          >
            测试进行中，请稍候...
          </div>
        )}

        {/* Results */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {results.map((result, index) => (
            <div
              key={index}
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: "6px",
                padding: "20px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "12px",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "500",
                    color: "#0F172A",
                  }}
                >
                  {result.test}
                </h3>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "12px" }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      color: "#64748B",
                    }}
                  >
                    {result.time}
                  </span>
                  <span
                    style={{
                      padding: "4px 12px",
                      borderRadius: "999px",
                      fontSize: "12px",
                      fontWeight: "500",
                      backgroundColor: result.success ? "#D1FAE5" : "#FEE2E2",
                      color: result.success ? "#065F46" : "#991B1B",
                    }}
                  >
                    {result.success ? "成功" : "失败"}
                  </span>
                </div>
              </div>
              <pre
                style={{
                  backgroundColor: "#F8FAFC",
                  padding: "16px",
                  borderRadius: "4px",
                  fontSize: "12px",
                  overflow: "auto",
                  maxHeight: "400px",
                  color: "#0F172A",
                  fontFamily: "monospace",
                  margin: 0,
                }}
              >
                {result.result}
              </pre>
            </div>
          ))}
        </div>

        {results.length === 0 && !loading && (
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "6px",
              padding: "60px 20px",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: "14px", color: "#64748B" }}>
              点击上方按钮开始测试 API
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
