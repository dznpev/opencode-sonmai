import { Rpc } from "@opencode/plugin/rpc"

export const Sonmai = Rpc.define({
  id: "opencode-sonmai",
  methods: {
    readFile: {
      input: {
        type: "object",
        properties: {
          path: { type: "string" },
          maxBytes: { type: "number" },
        },
        required: ["path", "maxBytes"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          dataBase64: { type: "string" },
          bytes: { type: "number" },
        },
        required: ["dataBase64", "bytes"],
        additionalProperties: false,
      },
      errors: {
        too_large: {
          type: "object",
          properties: {
            path: { type: "string" },
            size: { type: "number" },
            maxBytes: { type: "number" },
          },
          required: ["path", "size", "maxBytes"],
          additionalProperties: false,
        },
        not_file: {
          type: "object",
          properties: { path: { type: "string" } },
          required: ["path"],
          additionalProperties: false,
        },
        bad_input: {
          type: "object",
          properties: { reason: { type: "string" } },
          required: ["reason"],
          additionalProperties: false,
        },
      },
    },
    loadWebFont: {
      input: {
        type: "object",
        properties: {
          family: { type: "string" },
          weights: { type: "array", items: { type: "number" } },
        },
        required: ["family", "weights"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          css: { type: "string" },
          bytes: { type: "number" },
        },
        required: ["css", "bytes"],
        additionalProperties: false,
      },
      errors: {
        not_allowed: {
          type: "object",
          properties: { family: { type: "string" } },
          required: ["family"],
          additionalProperties: false,
        },
        too_large: {
          type: "object",
          properties: { bytes: { type: "number" } },
          required: ["bytes"],
          additionalProperties: false,
        },
        network: {
          type: "object",
          properties: { message: { type: "string" } },
          required: ["message"],
          additionalProperties: false,
        },
      },
    },
  },
  events: {},
})
