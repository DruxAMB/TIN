import * as arkiv from '@arkiv-network/sdk';
import { privateKeyToAccount } from 'viem/accounts';
import { http } from 'viem';

// Create payload helpers following docs pattern
const stringToPayload = (str: string) => new TextEncoder().encode(str);
const payloadToString = (payload: Uint8Array) => new TextDecoder().decode(payload);

// Environment configuration
const PRIVATE_KEY = process.env.NEXT_PUBLIC_ARKIV_PRIVATE_KEY || '0x0988d9711a5b5501f2a53197339de5e582a932dc0e8708569da0803749aadb8a';
const RPC_URL = process.env.NEXT_PUBLIC_ARKIV_RPC_URL || 'https://mendoza.hoodi.arkiv.network/rpc';

// Define Mendoza testnet chain configuration manually
const mendozaChain = {
  id: 60138453025,
  name: 'Mendoza Testnet',
  network: 'mendoza',
  nativeCurrency: {
    decimals: 18,
    name: 'ARK',
    symbol: 'ARK',
  },
  rpcUrls: {
    default: {
      http: [RPC_URL],
    },
    public: {
      http: [RPC_URL],
    },
  },
  blockExplorers: {
    default: {
      name: 'Mendoza Explorer',
      url: 'https://explorer.mendoza.hoodi.arkiv.network',
    },
  },
};

// Subscription storage
const subscriptions = new Map<string, Function[]>();
let subscriptionCounter = 0;

// Text encoder/decoder for payload handling
const enc = new TextEncoder();
const dec = new TextDecoder();

// Batching system for efficient transactions
interface BatchRequest {
  collection: string;
  data: any;
  options: { ttl?: number };
  resolve: (result: any) => void;
  reject: (error: any) => void;
}

const batchQueue: BatchRequest[] = [];
let batchTimeout: NodeJS.Timeout | null = null;
const BATCH_DELAY_MS = 2000; // 2 seconds

// Process batch queue using mutateEntities
async function processBatch(walletClient: any) {
  if (batchQueue.length === 0) return;
  
  console.log(`🔄 Processing batch of ${batchQueue.length} memory creations...`);
  
  const currentBatch = [...batchQueue];
  batchQueue.length = 0; // Clear queue
  
  try {
    // Create batch request following docs pattern
    const creates = currentBatch.map((request) => {
      const jsonString = JSON.stringify(request.data);
      const payload = stringToPayload(jsonString);
      
      return {
        payload,
        contentType: 'application/json',
        attributes: [
          { key: 'collection', value: request.collection },
          { key: 'type', value: request.data.data?.agentType || 'data' },
          { key: 'created', value: Date.now().toString() },
          ...(request.data.data?.agentType ? [{ key: 'agentType', value: request.data.data.agentType }] : []),
          ...(request.data.data?.mysteryId ? [{ key: 'mysteryId', value: request.data.data.mysteryId }] : []),
        ],
        expiresIn: request.options.ttl || 3600
      };
    });

    // Send batch transaction
    const result = await walletClient.mutateEntities({ creates });
    console.log(`✅ BATCH SUCCESS: Created ${creates.length} memories in single transaction`, {
      txHash: result.txHash,
      explorerUrl: `https://explorer.mendoza.hoodi.arkiv.network/tx/${result.txHash}`
    });

    // Resolve all pending requests with success
    currentBatch.forEach((request, index) => {
      const entityKey = result.entityKeys ? result.entityKeys[index] : `0x${Date.now().toString(16)}${index}`;
      request.resolve({
        id: entityKey, // Use entityKey as the ID for Arkiv compatibility
        entityKey,
        txHash: result.txHash,
        success: true
      });
    });

  } catch (error) {
    console.error('❌ BATCH ERROR:', error);
    
    // Reject all pending requests
    currentBatch.forEach(request => {
      request.reject(error);
    });
  }
}

// Create real Arkiv client with wallet and public clients
export function createRealArkivClient() {
  // Try to use arkiv.mendoza first (as per docs), fallback to custom chain
  let chain;
  try {
    chain = (arkiv as any).mendoza;
    console.log('✅ Using arkiv.mendoza chain from SDK');
  } catch (e) {
    chain = mendozaChain;
    console.log('⚠️ Using custom mendozaChain (arkiv.mendoza not available)');
  }

  // Set up wallet client for write operations
  const walletClient = arkiv.createWalletClient({
    chain: chain,
    transport: arkiv.http(RPC_URL),
    account: privateKeyToAccount(PRIVATE_KEY as `0x${string}`),
  });

  // Set up public client for read operations  
  const publicClient = arkiv.createPublicClient({
    chain: chain,
    transport: http(RPC_URL),
  });

  return {
    // CRUD Operations using Arkiv entities with batching
    async create(collection: string, data: any, options: { ttl?: number } = {}) {
      return new Promise((resolve, reject) => {
        console.log('� BATCHING: Adding memory creation to batch queue...', {
          collection,
          dataType: data.data?.agentType || 'unknown',
          queueLength: batchQueue.length
        });

        // Add to batch queue
        batchQueue.push({
          collection,
          data,
          options,
          resolve,
          reject
        });

        // Start batch timer if not already running
        if (!batchTimeout) {
          batchTimeout = setTimeout(async () => {
            batchTimeout = null;
            await processBatch(walletClient);
          }, BATCH_DELAY_MS);
          
          console.log(`⏰ BATCHING: Timer started, will process batch in ${BATCH_DELAY_MS}ms`);
        }
      });
    },

    async read(collection: string, id: string) {
      try {
        // In real Arkiv, the id is the entityKey (should be hex format)
        const entity = await publicClient.getEntity(id as `0x${string}`);
        
        if (!entity) {
          return null;
        }

        // Decode payload back to object (following docs pattern)
        if (!entity.payload) {
          throw new Error('Entity payload is missing');
        }
        const jsonString = payloadToString(entity.payload);
        const data = JSON.parse(jsonString);
        
        return {
          id,
          data,
          metadata: {
            created: entity.attributes.find((attr: any) => attr.key === 'created')?.value || '0',
            collection,
            txHash: (entity as any).txHash, // Type assertion for missing property
            expiresAt: (entity as any).expiresAt, // Type assertion for missing property
          }
        };
      } catch (error) {
        console.error('❌ Arkiv read error:', error);
        return null;
      }
    },

    async update(collection: string, id: string, updates: any, options: { ttl?: number } = {}) {
      try {
        // In Arkiv, we can't update entities directly, but we can create new ones
        // For memory updates, we'll create a new entity with updated data
        const existingEntity = await this.read(collection, id);
        if (!existingEntity) {
          throw new Error(`Entity ${id} not found for update`);
        }

        const updatedData = { ...existingEntity.data, ...updates };
        
        // Create new entity with updated data
        const result = await this.create(collection, updatedData, options);
        
        return { id: (result as any).id, success: true, txHash: (result as any).txHash };
      } catch (error) {
        console.error('❌ Arkiv update error:', error);
        throw error;
      }
    },

    async delete(collection: string, id: string) {
      // Arkiv entities expire naturally, but we can't delete them manually
      // For the demo, we'll just return true to maintain compatibility
      console.warn('⚠️ Arkiv entities cannot be manually deleted - they expire based on TTL');
      return true;
    },

    async query(collection: string, query: any = {}) {
      try {
        // For now, we'll implement a basic query that fetches recent entities
        // In a real implementation, you'd use Arkiv's query capabilities
        console.warn('⚠️ Complex queries not yet implemented - returning empty results');
        return [];
      } catch (error) {
        console.error('❌ Arkiv query error:', error);
        return [];
      }
    },

    // Subscription operations (simplified for demo)
    async subscribe(channel: string, callback: Function) {
      const subscriptionId = `sub_${++subscriptionCounter}_${Date.now()}`;
      
      if (!subscriptions.has(channel)) {
        subscriptions.set(channel, []);
      }
      subscriptions.get(channel)!.push(callback);
      
      console.log(`📡 Subscribed to channel: ${channel} (${subscriptionId})`);
      
      return { 
        channel, 
        subscriptionId,
        unsubscribe: () => this.unsubscribe({ channel, callback }) 
      };
    },

    async unsubscribe(subscription: { channel: string; callback?: Function }) {
      const callbacks = subscriptions.get(subscription.channel);
      if (callbacks && subscription.callback) {
        const index = callbacks.indexOf(subscription.callback);
        if (index > -1) callbacks.splice(index, 1);
      }
      console.log(`📡 Unsubscribed from channel: ${subscription.channel}`);
    },

    async publish(channel: string, data: any) {
      const callbacks = subscriptions.get(channel);
      if (callbacks) {
        callbacks.forEach(callback => {
          try {
            callback(data);
          } catch (error) {
            console.error('Real Arkiv subscription callback error:', error);
          }
        });
      }
      
      // Also store the event as an entity for persistence
      try {
        await this.create('events', {
          type: 'published_event',
          channel,
          data,
          timestamp: Date.now()
        }, { ttl: 3600 }); // 1 hour TTL for events
      } catch (error) {
        console.error('❌ Failed to persist published event:', error);
      }
    },

    // Batch operations for better performance
    async batchCreate(collection: string, items: any[], options: { ttl?: number } = {}) {
      try {
        const creates = items.map(data => ({
          payload: enc.encode(JSON.stringify(data)),
          contentType: 'application/json' as any,
          attributes: [
            { key: 'collection', value: collection },
            { key: 'type', value: data.type || 'data' },
            { key: 'created', value: Date.now().toString() },
            ...(data.agentType ? [{ key: 'agentType', value: data.agentType }] : []),
            ...(data.mysteryId ? [{ key: 'mysteryId', value: data.mysteryId }] : []),
          ],
          expiresIn: options.ttl || 3600,
        }));

        const result = await walletClient.mutateEntities({ creates });
        console.log(`✅ Batch created ${creates.length} entities in collection: ${collection}`);
        
        return result;
      } catch (error) {
        console.error('❌ Arkiv batch create error:', error);
        throw error;
      }
    },

    // Utility methods
    getWalletAddress() {
      return walletClient.account.address;
    },

    async getTransactionStatus(txHash: string) {
      try {
        const receipt = await publicClient.waitForTransactionReceipt({ 
          hash: txHash as `0x${string}` 
        });
        return receipt;
      } catch (error) {
        console.error('❌ Failed to get transaction status:', error);
        return null;
      }
    },

    // Debug methods
    getActiveSubscriptions() {
      return Array.from(subscriptions.keys());
    },

    async healthCheck() {
      try {
        // Try to read the chain ID to verify connection
        const chainId = await publicClient.getChainId();
        console.log(`✅ Arkiv client healthy - Chain ID: ${chainId}`);
        return true;
      } catch (error) {
        console.error('❌ Arkiv client health check failed:', error);
        return false;
      }
    }
  };
}

// Initialize and export the client
let arkivClient: any = null;

export async function getRealArkivClient() {
  if (!arkivClient) {
    console.log('🚀 Initializing real Arkiv client...');
    arkivClient = createRealArkivClient();
    
    // Perform detailed health check
    console.log('🔍 Checking wallet and network...');
    const walletAddress = arkivClient.getWalletAddress();
    console.log('👛 Wallet address:', walletAddress);
    
    const isHealthy = await arkivClient.healthCheck();
    if (!isHealthy) {
      console.warn('⚠️ Arkiv client may not be properly connected');
    } else {
      console.log('✅ Network connection verified');
    }
  }
  
  return arkivClient;
}
