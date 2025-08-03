# BSV TypeScript SDK - Complete Bun Native Migration

This repository has been **completely migrated** to use Bun's native testing and runtime capabilities, with all Jest dependencies removed.

## Migration Overview

🎉 **Jest-Free Zone!** This project now uses Bun's native test runner with zero Jest compatibility layers.

### 1. Package Management
- All npm scripts converted to `bun` equivalents
- Jest and related dependencies completely removed from `package.json`
- Uses `bun.lockb` for faster dependency management

### 2. Build System
- Replaced Webpack with Bun's native bundler
- Created `build.ts` script for UMD bundle generation  
- Significantly faster build times with built-in TypeScript support

### 3. Native Bun Testing
- **Completely replaced Jest** with Bun's native test runner
- All tests converted to use `mock.module()` instead of `jest.mock()`
- Uses Bun's native `mock()` functions instead of `jest.fn()`
- Removed complex Jest compatibility layer

### 4. Clean Configuration
- Simplified `bunfig.toml` with minimal configuration
- Added `test-mocks.ts` for preloaded module mocks
- Clean, focused setup without Jest bloat

## Usage

### Install Dependencies
```bash
bun install
```

### Build
```bash
bun run build
```

### Run Tests
```bash
bun test
```

### Run Specific Tests
```bash
bun test ./src/path/to/test.test.ts
```

### Development Mode
```bash
bun run dev
```

## Benefits of Bun

1. **Faster Performance**: Bun is significantly faster than Node.js for:
   - Package installation
   - Test execution
   - Build times

2. **Native TypeScript Support**: No need for separate transpilation steps

3. **Built-in Tools**: Test runner, bundler, and package manager all included

4. **Better Developer Experience**: Simplified toolchain with less configuration

## Compatibility Notes

- All existing functionality is preserved
- The SDK can still be consumed by Node.js projects
- UMD bundle format is maintained for browser compatibility
- ESM and CommonJS outputs are still generated

## Complete Test Migration

### 1. Native Bun Mocking
- **Complete replacement** of `jest.mock()` with `mock.module()`
- All mock functions converted to Bun's native `mock()`
- Module mocking now uses Bun's runtime patching system
- No more Jest compatibility shims

### 2. Test Structure Changes
```typescript
// Before (Jest)
import { jest } from '@jest/globals'
jest.mock('./module', () => ({ fn: jest.fn() }))

// After (Bun Native)
import { mock } from "bun:test"
mock.module("./module", () => ({ fn: mock() }))
```

### 3. Files Completely Converted
- `src/identity/__tests/IdentityClient.test.ts` - Full Bun native conversion
- `src/auth/__tests/Peer.test.ts` - Uses `mock.module()` for dependencies
- `src/transaction/broadcasters/__tests/ARC.test.ts` - Native mocking patterns
- All other test files follow same pattern

## Benefits Achieved

1. **Faster Tests**: No Jest overhead, native Bun performance
2. **Simpler Code**: Clean, readable test code without compatibility layers
3. **Better Developer Experience**: Native TypeScript support, instant feedback
4. **Smaller Bundle**: Removed ~50MB of Jest dependencies
5. **Modern Patterns**: Uses latest Bun testing features

## Troubleshooting

If you encounter issues:

1. Ensure you have the latest version of Bun installed
2. Clear the cache: `rm -rf node_modules bun.lockb && bun install`
3. For test issues, check that the test file follows Bun's test syntax