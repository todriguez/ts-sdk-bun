import { describe, it, expect, beforeEach, mock } from "bun:test"
import ARC from '../../../transaction/broadcasters/ARC'
import { NodejsHttpClient } from '../../../transaction/http/NodejsHttpClient'
import { FetchHttpClient } from '../../../transaction/http/FetchHttpClient'
import { HttpClientRequestOptions } from '../../http'
import { RequestOptions } from 'https'

// Mock Transaction module
mock.module("../../../transaction/Transaction", () => ({
  default: class MockTransaction {
    toHex(): string {
      return 'mocked_transaction_hex'
    }
    toHexEF(): string {
      return 'mocked_transaction_hexEF'
    }
  }
}))

// Import Transaction after mocking
import Transaction from '../../../transaction/Transaction'

describe('ARC Broadcaster', () => {
  const URL = 'https://example.com'
  const successResponse = {
    status: 200,
    data: {
      txid: 'mocked_txid',
      txStatus: 'success',
      extraInfo: 'received'
    }
  }

  let transaction: Transaction

  beforeEach(() => {
    transaction = new Transaction()
  })

  it('should broadcast successfully using window.fetch', async () => {
    // Mocking fetch
    const mockFetch = mock(async () => ({
      ok: true,
      json: async () => successResponse.data,
      headers: {
        get: mock((name: string) => {
          if (name === 'Content-Type') return 'application/json'
          return null
        })
      }
    })) as any

    const broadcaster = new ARC(URL, { httpClient: new FetchHttpClient(mockFetch) })
    const result = await broadcaster.broadcast(transaction)

    expect(result).toEqual({
      status: 'success',
      txid: 'mocked_txid',
      message: 'success mocked_txid'
    })
  })

  it('should handle non-200 status in window.fetch', async () => {
    const mockFetch = mock(async () => ({
      ok: false,
      status: 400,
      text: async () => 'Bad Request',
      headers: {
        get: mock((name: string) => {
          if (name === 'Content-Type') return 'text/plain'
          return null
        })
      }
    })) as any

    const broadcaster = new ARC(URL, { httpClient: new FetchHttpClient(mockFetch) })
    
    await expect(broadcaster.broadcast(transaction)).rejects.toThrow(
      'Failed to broadcast transaction: 400 Bad Request'
    )
  })

  it('should broadcast successfully using Node.js https', async () => {
    // Create mock https module
    const mockRequest = mock((url: string, options: RequestOptions, callback: Function) => {
      const mockResponse = {
        statusCode: successResponse.status,
        statusMessage: 'OK',
        headers: {
          'content-type': 'application/json'
        },
        on: mock((event: string, handler: Function) => {
          if (event === 'data') {
            handler(JSON.stringify(successResponse.data))
          }
          if (event === 'end') {
            handler()
          }
        })
      }
      callback(mockResponse)
      return {
        on: mock(),
        write: mock(),
        end: mock()
      }
    })

    // Create mock https module
    const mockHttps = {
      request: mockRequest
    }

    const broadcaster = new ARC(URL, { httpClient: new NodejsHttpClient(mockHttps) })
    const result = await broadcaster.broadcast(transaction)

    expect(result).toEqual({
      status: 'success',
      txid: 'mocked_txid',
      message: 'success mocked_txid'
    })
  })

  it('should handle non-200 status in Node.js https', async () => {
    const mockRequest = mock((url: string, options: RequestOptions, callback: Function) => {
      const mockResponse = {
        statusCode: 400,
        statusMessage: 'Bad Request',
        headers: {
          'content-type': 'text/plain'
        },
        on: mock((event: string, handler: Function) => {
          if (event === 'data') {
            handler('Bad Request')
          }
          if (event === 'end') {
            handler()
          }
        })
      }
      callback(mockResponse)
      return {
        on: mock(),
        write: mock(),
        end: mock()
      }
    })

    const mockHttps = {
      request: mockRequest
    }

    const broadcaster = new ARC(URL, { httpClient: new NodejsHttpClient(mockHttps) })
    
    await expect(broadcaster.broadcast(transaction)).rejects.toThrow(
      'Failed to broadcast transaction: 400 Bad Request'
    )
  })

  it('should handle error in Node.js https', async () => {
    const mockRequest = mock(() => {
      const req = {
        on: mock((event: string, handler: Function) => {
          if (event === 'error') {
            handler(new Error('Network error'))
          }
        }),
        write: mock(),
        end: mock()
      }
      return req
    })

    const mockHttps = {
      request: mockRequest
    }

    const broadcaster = new ARC(URL, { httpClient: new NodejsHttpClient(mockHttps) })
    
    await expect(broadcaster.broadcast(transaction)).rejects.toThrow('Network error')
  })

  it('should handle various ARC response statuses', async () => {
    const testCases = [
      {
        data: { txid: 'abc123', txStatus: 'SEEN_ON_NETWORK' },
        expected: { status: 'success', txid: 'abc123', message: 'SEEN_ON_NETWORK abc123' }
      },
      {
        data: { txid: 'def456', txStatus: 'MINED', extraInfo: 'block_hash:123' },
        expected: { status: 'success', txid: 'def456', message: 'MINED def456' }
      },
      {
        data: { txid: '', txStatus: 'MALFORMED', extraInfo: 'Invalid script' },
        expected: { status: 'error', txid: '', message: 'Invalid script' }
      },
      {
        data: { txid: '', txStatus: 'REJECTED', extraInfo: 'Transaction rejected' },
        expected: { status: 'error', txid: '', message: 'Transaction rejected' }
      }
    ]

    for (const testCase of testCases) {
      const mockFetch = mock(async () => ({
        ok: true,
        json: async () => testCase.data,
        headers: {
          get: mock((name: string) => {
            if (name === 'Content-Type') return 'application/json'
            return null
          })
        }
      })) as any

      const broadcaster = new ARC(URL, { httpClient: new FetchHttpClient(mockFetch) })
      const result = await broadcaster.broadcast(transaction)

      expect(result).toEqual(testCase.expected)
    }
  })

  it('should use extended format when specified in options', async () => {
    const capturedBody = { value: '' }
    
    const mockFetch = mock(async (url: string, options: any) => {
      capturedBody.value = options.body
      return {
        ok: true,
        json: async () => successResponse.data,
        headers: {
          get: mock((name: string) => {
            if (name === 'Content-Type') return 'application/json'
            return null
          })
        }
      }
    }) as any

    const broadcaster = new ARC(URL, { 
      httpClient: new FetchHttpClient(mockFetch),
      format: 'ef'
    })
    
    await broadcaster.broadcast(transaction)

    // Check that toHexEF was used
    expect(capturedBody.value).toContain('mocked_transaction_hexEF')
  })

  it('should include custom headers when provided', async () => {
    const capturedHeaders = { value: {} }
    
    const mockFetch = mock(async (url: string, options: any) => {
      capturedHeaders.value = options.headers
      return {
        ok: true,
        json: async () => successResponse.data,
        headers: {
          get: mock((name: string) => {
            if (name === 'Content-Type') return 'application/json'
            return null
          })
        }
      }
    }) as any

    const customHeaders = { 'X-Custom-Header': 'test-value' }
    const broadcaster = new ARC(URL, { 
      httpClient: new FetchHttpClient(mockFetch),
      headers: customHeaders
    })
    
    await broadcaster.broadcast(transaction)

    expect(capturedHeaders.value).toMatchObject({
      'Content-Type': 'application/json',
      'X-Custom-Header': 'test-value'
    })
  })
})