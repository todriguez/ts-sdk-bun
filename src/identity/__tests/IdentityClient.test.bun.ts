import { WalletCertificate, WalletInterface } from '../../wallet/index'
import { IdentityClient } from '../IdentityClient'
import { Certificate } from '../../auth/certificates/index.js'
import { KNOWN_IDENTITY_TYPES, defaultIdentity } from '../types/index.js'
import { mock } from 'bun:test'

// Create mock implementations
const mockPushDrop = () => ({
  lock: () => Promise.resolve({
    toHex: () => 'lockingScriptHex'
  }),
  unlock: jest.fn()
})

const mockTopicBroadcaster = () => ({
  broadcast: () => Promise.resolve('broadcastResult')
})

const mockTransaction = {
  fromAtomicBEEF: (tx: any) => ({
    toHexBEEF: () => 'transactionHex'
  }),
  fromBEEF: jest.fn()
}

// Override imports for testing
jest.mock('../../script', () => ({
  PushDrop: mockPushDrop
}))

jest.mock('../../overlay-tools/index.js', () => ({
  TopicBroadcaster: mockTopicBroadcaster
}))

jest.mock('../../transaction/index.js', () => ({
  Transaction: mockTransaction
}))

describe('IdentityClient', () => {
  let walletMock: Partial<WalletInterface>
  let identityClient: IdentityClient

  beforeEach(() => {
    // Create a fake wallet implementing the methods used by IdentityClient.
    walletMock = {
      proveCertificate: jest.fn(() => Promise.resolve({ keyringForVerifier: 'fakeKeyring' })),
      createAction: jest.fn(() => Promise.resolve({
        tx: [1, 2, 3],
        signableTransaction: { tx: [1, 2, 3], reference: 'ref' }
      })),
      listCertificates: jest.fn(() => Promise.resolve({ certificates: [] })),
      createCertificate: jest.fn(() => Promise.resolve('created certificate'))
    }
    identityClient = new IdentityClient(walletMock as WalletInterface)
  })

  describe('acquireIdentity', () => {
    it('should use defaultIdentity if no customIdentity is provided', async () => {
      const result = await identityClient.acquireIdentity()
      expect(result.type).toBe(defaultIdentity.type)
      expect(result.subject).toBe(defaultIdentity.subject)
    })

    it('should use customIdentity if provided', async () => {
      const customIdentity = {
        type: 'Custom Type',
        subject: 'Custom Subject'
      }
      const result = await identityClient.acquireIdentity(customIdentity)
      expect(result.type).toBe(customIdentity.type)
      expect(result.subject).toBe(customIdentity.subject)
    })

    it('should save a certificate when returning identity', async () => {
      await identityClient.acquireIdentity()
      expect(walletMock.createCertificate).toHaveBeenCalled()
    })
  })

  describe('changeIdentity', () => {
    it('should change identity and save a new certificate', async () => {
      const newIdentity = {
        type: 'New Type',
        subject: 'New Subject'
      }
      const result = await identityClient.changeIdentity(newIdentity)
      expect(result.type).toBe(newIdentity.type)
      expect(result.subject).toBe(newIdentity.subject)
      expect(walletMock.createCertificate).toHaveBeenCalled()
    })
  })
})