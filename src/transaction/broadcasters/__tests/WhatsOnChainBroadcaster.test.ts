import { describe, it, expect, beforeEach, mock } from "bun:test"
import { NodejsHttpClient, HttpsNodejs } from '../../../transaction/http/NodejsHttpClient'
import WhatsOnChainBroadcaster from '../../../transaction/broadcasters/WhatsOnChainBroadcaster'
import { FetchHttpClient } from '../../../transaction/http/FetchHttpClient'

// Mock Transaction module
mock.module("../../../transaction/Transaction", () => ({
  default: class MockTransaction {
    toHex(): String {
      return 'mocked_transaction_hex'
    }

    toHexEF(): String {
      return 'mocked_transaction_hexEF'
    }
  }
}))

// Import Transaction after mocking
import Transaction from '../../../transaction/Transaction'

describe('WhatsOnChainBroadcaster', () => {
  const network = 'main'
  const successResponse = {
    status: 200,
    data: 'mocked_txid'
  }

  let transaction: Transaction

  beforeEach(() => {
    transaction = new Transaction()
  })

  it('should broadcast successfully using window.fetch', async () => {
    // Mocking window.fetch
    const mockFetch = mock(async () => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: {
        get: (key: string) => {
          if (key === 'Content-Type') return 'text/plain'
          return null
        }
      },
      text: async () => 'mocked_txid'
    }))
    global.window = { fetch: mockFetch } as any

    const broadcaster = new WhatsOnChainBroadcaster(network)
    const response = await broadcaster.broadcast(transaction)

    expect(mockFetch).toHaveBeenCalled()
    expect(response).toEqual({
      status: 'success',
      txid: 'mocked_txid',
      message: 'broadcast successful'
    })
  })

  it('should broadcast successfully using Node.js https', async () => {
    // Mocking Node.js https module
    const mockRequest = mock((url: string, options: any, callback: Function) => {
      const mockResponse = {
        statusCode: 200,
        statusMessage: 'OK',
        headers: {
          'content-type': 'text/plain'
        },
        on: mock((event: string, handler: Function) => {
          if (event === 'data') handler('mocked_txid')
          if (event === 'end') handler()
        })
      }
      callback(mockResponse)
      return {
        on: mock(),
        write: mock(),
        end: mock()
      }
    })
    
    const mockHttps = { request: mockRequest }
    global.window = {} as any

    const broadcaster = new WhatsOnChainBroadcaster(network, new NodejsHttpClient(mockHttps))
    const response = await broadcaster.broadcast(transaction)

    expect(response).toEqual({
      status: 'success',
      txid: 'mocked_txid',
      message: 'broadcast successful'
    })
  })

  it('should broadcast successfully using provided fetch', async () => {
    const mockFetch = mock(async () => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: {
        get: (key: string) => {
          if (key === 'Content-Type') return 'text/plain'
          return null
        }
      },
      text: async () => 'mocked_txid'
    }))

    const broadcaster = new WhatsOnChainBroadcaster(
      network,
      new FetchHttpClient(mockFetch)
    )
    const response = await broadcaster.broadcast(transaction)

    expect(mockFetch).toHaveBeenCalled()
    expect(response).toEqual({
      status: 'success',
      txid: 'mocked_txid',
      message: 'broadcast successful'
    })
  })

  it('should broadcast successfully using provided https', async () => {
    const mockRequest = mock((url: string, options: any, callback: Function) => {
      const mockResponse = {
        statusCode: 200,
        statusMessage: 'OK',
        headers: {
          'content-type': 'text/plain'
        },
        on: mock((event: string, handler: Function) => {
          if (event === 'data') handler('mocked_txid')
          if (event === 'end') handler()
        })
      }
      callback(mockResponse)
      return {
        on: mock(),
        write: mock(),
        end: mock()
      }
    })
    
    const mockHttps = { request: mockRequest } as unknown as HttpsNodejs
    const broadcaster = new WhatsOnChainBroadcaster(
      network,
      new NodejsHttpClient(mockHttps)
    )

    const response = await broadcaster.broadcast(transaction)

    expect(response).toEqual({
      status: 'success',
      txid: 'mocked_txid',
      message: 'broadcast successful'
    })
  })

  it('should handle network errors', async () => {
    const mockFetch = mock(async () => {
      throw new Error('Network error')
    })
    global.window = { fetch: mockFetch } as any

    const broadcaster = new WhatsOnChainBroadcaster(network)
    const response = await broadcaster.broadcast(transaction)

    expect(mockFetch).toHaveBeenCalled()
    expect(response).toEqual({
      status: 'error',
      code: '500',
      description: 'Network error'
    })
  })

  it('should handle non-200 responses', async () => {
    const mockFetch = mock(async () => ({
      ok: false,
      status: 400,
      statusText: 'Bad request',
      headers: {
        get: (key: string) => {
          if (key === 'Content-Type') return 'text/plain'
          return null
        }
      },
      text: async () => 'Bad request'
    }))
    global.window = { fetch: mockFetch } as any

    const broadcaster = new WhatsOnChainBroadcaster(network)
    const response = await broadcaster.broadcast(transaction)

    expect(mockFetch).toHaveBeenCalled()
    expect(response).toEqual({
      status: 'error',
      code: '400',
      description: 'Bad request'
    })
  })
})
