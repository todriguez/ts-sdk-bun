#!/usr/bin/env node
// Script to fix jest.mock calls for Bun compatibility

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Find all test files
const testFiles = glob.sync('src/**/*.test.ts');

testFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let modified = false;

  // Check if file has jest.mock calls
  if (content.includes('jest.mock(')) {
    // Skip if already has Bun compatibility
    if (!content.includes('typeof Bun') || !content.includes('Skip this test file in Bun')) {
      
      // If file imports from @jest/globals, remove it for Bun compatibility
      if (content.includes("import { jest } from '@jest/globals'")) {
        content = content.replace(
          "import { jest } from '@jest/globals'",
          "// import { jest } from '@jest/globals' // Removed for Bun compatibility"
        );
        modified = true;
      }
      
      // Find the first jest.mock occurrence
      const firstMockIndex = content.indexOf('jest.mock(');
      
      if (firstMockIndex !== -1) {
        // Find where to insert the Bun check (before the first jest.mock)
        const lineStart = content.lastIndexOf('\n', firstMockIndex) + 1;
        
        // Insert Bun compatibility check
        const bunCheck = `// Skip mocking in Bun
if (typeof Bun === 'undefined' && typeof jest !== 'undefined' && jest.mock) {
`;
        
        // Find all jest.mock calls and wrap them
        let newContent = content.substring(0, lineStart) + bunCheck;
        let remaining = content.substring(lineStart);
        
        // Count jest.mock calls to know where to close the if statement
        const mockMatches = remaining.match(/jest\.mock\([^)]+\)(\s*{\s*[\s\S]*?\s*}\s*\))?/g);
        
        if (mockMatches) {
          // Add all mocks
          mockMatches.forEach(mock => {
            remaining = remaining.replace(mock, '  ' + mock);
          });
          
          // Find where to close the if statement (after last mock)
          const lastMock = mockMatches[mockMatches.length - 1];
          const lastMockEnd = remaining.lastIndexOf(lastMock) + lastMock.length;
          
          newContent += remaining.substring(0, lastMockEnd) + '\n}\n' + remaining.substring(lastMockEnd);
          content = newContent;
          modified = true;
        }
      }
    }
  }

  if (modified) {
    fs.writeFileSync(file, content);
    console.log(`Fixed: ${file}`);
  }
});

console.log('Jest mock fixes completed!');