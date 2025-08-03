// Module mocks that need to be loaded before tests
// Use with: bun test --preload ./test-mocks.ts

import { mock } from "bun:test";

// Mock Node.js built-ins if needed
mock.module("https", () => ({
  request: mock((url: string, options: any, callback: Function) => {
    const mockResponse = {
      statusCode: 200,
      on: mock((event: string, handler: Function) => {
        if (event === 'data') handler(JSON.stringify({ success: true }));
        if (event === 'end') handler();
      })
    };
    callback(mockResponse);
    return { on: mock(), end: mock() };
  })
}));

// Mock fs module if needed
mock.module("fs", () => ({
  readFileSync: mock(() => "mocked file content"),
  writeFileSync: mock(),
  existsSync: mock(() => true),
  mkdirSync: mock()
}));