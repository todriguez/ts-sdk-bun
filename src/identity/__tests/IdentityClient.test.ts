import { describe, it, expect, beforeEach, mock, spyOn } from "bun:test"
import { WalletCertificate, WalletInterface } from '../../wallet/index'
import { IdentityClient } from '../IdentityClient'
import { Certificate } from '../../auth/certificates/index.js'
import { KNOWN_IDENTITY_TYPES, defaultIdentity } from '../types/index.js'

// Mock modules using Bun's native mock.module
mock.module("../../script", () => ({
  PushDrop: class MockPushDrop {
    lock = mock(async () => ({
      toHex: () => 'lockingScriptHex'
    }))
    unlock = mock()
  }
}))

mock.module("../../overlay-tools/index.js", () => ({
  TopicBroadcaster: class MockTopicBroadcaster {
    broadcast = mock(async () => 'broadcastResult')
  }
}))

mock.module("../../transaction/index.js", () => ({
  Transaction: {
    fromAtomicBEEF: mock((tx: any) => ({
      toHexBEEF: () => 'transactionHex'
    })),
    fromBEEF: mock()
  }
}))

describe('IdentityClient', () => {
  let walletMock: Partial<WalletInterface>
  let identityClient: IdentityClient

  beforeEach(() => {
    // Create a fake wallet implementing the methods used by IdentityClient
    walletMock = {
      proveCertificate: mock(async () => ({ keyringForVerifier: 'fakeKeyring' })),
      createAction: mock(async () => ({
        tx: [1, 2, 3],
        signableTransaction: { tx: [1, 2, 3], reference: 'ref' }
      })),
      listCertificates: mock(async () => ({ certificates: [] })),
      acquireCertificate: mock(async () => ({
        fields: { name: 'Alice' },
        verify: mock(async () => true)
      })),
      signAction: mock(async () => ({ tx: [4, 5, 6] })),
      getNetwork: mock(async () => ({ network: 'testnet' })),
      discoverByIdentityKey: mock(async () => ({ certificates: [] })),
      discoverByAttributes: mock(async () => ({ certificates: [] })),
      getPublicKey: mock(async () => ({
        toHex: () => '0123456789abcdef'
      })),
      createCertificate: mock(async () => 'created certificate'),
      proveCertificate: mock(async () => ({ keyringForVerifier: 'fakeKeyring' }))
    }

    identityClient = new IdentityClient(walletMock as WalletInterface)
  })

  describe('resolveByIdentityKey', () => {
    it('should resolve identity by identity key successfully', async () => {
      const mockArgs = {
        identityKey: 'test-identity-key',
        certifiers: ['test-certifier'],
        types: { 'test-type': ['name', 'email'] }
      }
      
      walletMock.discoverByIdentityKey = mock(async () => ({
        certificates: [{
          type: 'test-type',
          subject: 'test-subject',
          decryptedFields: { 
            name: 'Alice', 
            email: 'alice@example.com',
            profilePhoto: 'test-photo-url'
          },
          certifierInfo: {
            name: 'Test Certifier',
            iconUrl: 'test-icon-url'
          },
          certifier: 'test-certifier',
          serialNumber: '12345',
          signature: 'test-signature',
          revocationOutpoint: 'test-outpoint'
        }]
      }))

      const result = await identityClient.resolveByIdentityKey(mockArgs)
      expect(result).toBeDefined()
      expect(Array.isArray(result)).toBe(true)
      expect(walletMock.discoverByIdentityKey).toHaveBeenCalledWith(mockArgs, undefined)
    })
  })

  describe('resolveByAttributes', () => {
    it('should resolve identity by attributes successfully', async () => {
      const mockArgs = {
        attributes: { name: 'Alice' },
        certifiers: ['test-certifier']
      }
      
      walletMock.discoverByAttributes = mock(async () => ({
        certificates: [{
          type: 'test-type',
          subject: 'test-subject',
          decryptedFields: { 
            name: 'Alice',
            profilePhoto: 'test-photo-url'
          },
          certifierInfo: {
            name: 'Test Certifier',
            iconUrl: 'test-icon-url'
          },
          certifier: 'test-certifier',
          serialNumber: '12345',
          signature: 'test-signature',
          revocationOutpoint: 'test-outpoint'
        }]
      }))

      const result = await identityClient.resolveByAttributes(mockArgs)
      expect(result).toBeDefined()
      expect(Array.isArray(result)).toBe(true)
      expect(walletMock.discoverByAttributes).toHaveBeenCalledWith(mockArgs, undefined)
    })
  })

  describe('publiclyRevealAttributes', () => {
    it('should throw an error if no fields are provided to reveal', async () => {
      const certificate = {
        fields: { name: 'Alice' },
        verify: mock(async () => true),
        type: 'dummyType',
        serialNumber: 'dummySerial',
        subject: 'dummySubject',
        certifier: 'dummyCertifier',
        revocationOutpoint: 'dummyRevocation',
        signature: 'dummySignature'
      } as any as WalletCertificate
      const fieldsToReveal: string[] = []
      
      await expect(
        identityClient.publiclyRevealAttributes(certificate, fieldsToReveal)
      ).rejects.toThrow('You must reveal at least one field!')
    })

    it('should throw an error if certificate verification fails', async () => {
      const certificate = {
        fields: { name: 'Alice' },
        verify: mock(async () => { throw new Error('Verification error') }),
        type: 'dummyType',
        serialNumber: 'dummySerial',
        subject: 'dummySubject',
        certifier: 'dummyCertifier',
        revocationOutpoint: 'dummyRevocation',
        signature: 'dummySignature'
      } as any as WalletCertificate
      const fieldsToReveal = ['name']
      
      await expect(
        identityClient.publiclyRevealAttributes(certificate, fieldsToReveal)
      ).rejects.toThrow('Certificate verification failed!')
    })

    it('should publicly reveal attributes successfully', async () => {
      // Mock Certificate.verify to return false (we'll handle verification in the mock)
      const verifySpy = spyOn(Certificate.prototype, 'verify')
      verifySpy.mockResolvedValue(false)

      const certificate = {
        fields: { name: 'Alice' },
        verify: mock(async () => true),
        type: 'xCert',
        serialNumber: '12345',
        subject: 'abcdef1234567890',
        certifier: 'CertifierX',
        revocationOutpoint: 'outpoint1',
        signature: 'signature1'
      } as any as WalletCertificate

      const fieldsToReveal = ['name']
      const result = await identityClient.publiclyRevealAttributes(certificate, fieldsToReveal)
      
      // The method returns the broadcast result, which is 'broadcastResult' from our mock
      expect(result).toEqual('broadcastResult')
      expect(walletMock.createAction).toHaveBeenCalled()
    })
  })

  describe('parseIdentity (static method)', () => {
    it('should parse identity certificate correctly', () => {
      const mockCert = {
        type: 'default-type',
        subject: 'test-subject-key',
        decryptedFields: { 
          profilePhoto: 'test-photo-url',
          userName: 'Alice'
        },
        certifierInfo: {
          name: 'Test Certifier',
          iconUrl: 'test-icon-url'
        }
      }

      const result = IdentityClient.parseIdentity(mockCert)
      expect(result).toBeDefined()
      expect(result.identityKey).toBe('test-subject-key')
      expect(result.abbreviatedKey).toBe('test-subje...')
      expect(result.avatarURL).toBe('test-photo-url')
    })
  })

  it('should throw if createAction returns no tx', async () => {
    walletMock.createAction = mock(async () => ({
      tx: undefined,
      signableTransaction: { tx: [1, 2, 3], reference: 'ref' }
    }))

    const certificate = {
      fields: { name: 'Alice' },
      verify: mock(async () => true),
      type: 'xCert',
      serialNumber: '12345',
      subject: 'abcdef1234567890',
      certifier: 'CertifierX',
      revocationOutpoint: 'outpoint1',
      signature: 'signature1'
    } as any as WalletCertificate

    await expect(
      identityClient.publiclyRevealAttributes(certificate, ['name'])
    ).rejects.toThrow('Public reveal failed: failed to create action!')
  })
})