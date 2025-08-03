// Minimal Bun test setup
// No Jest compatibility - pure Bun testing

import { mock } from "bun:test";

// Preload any global mocks that need to be available before module import
// This file can be used with --preload flag if needed

// Example: Mock window/document for browser-dependent tests
if (typeof window === 'undefined') {
  // @ts-ignore
  global.window = {
    fetch: mock(() => Promise.resolve(new Response())),
    location: { href: 'http://localhost' }
  };
  // @ts-ignore
  global.document = {
    createElement: mock(() => ({})),
    createTextNode: mock(() => ({}))
  };
  // @ts-ignore
  global.navigator = {
    userAgent: 'Bun Test Runner'
  };
}

// Export commonly used test utilities
export { describe, it, test, expect, beforeEach, afterEach, beforeAll, afterAll, mock, spyOn } from "bun:test";