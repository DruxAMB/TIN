// Test file to understand Arkiv SDK structure and capabilities
// This will help us understand the actual API before integrating

import { AgentMemory } from '@/types/memory';

// Let's explore what the Arkiv SDK actually exports
export async function testArkivIntegration() {
  try {
    // Import and inspect the SDK
    const arkivSDK = await import('@arkiv-network/sdk');
    console.log('Arkiv SDK exports:', Object.keys(arkivSDK));
    
    // Try to understand the client creation
    if (arkivSDK.createClient) {
      console.log('createClient function available');
      
      // Try to create a client with minimal config
      const client = arkivSDK.createClient({
        transport: arkivSDK.http('https://api.arkiv.network')
      });
      
      console.log('Client created, methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(client)));
      
      return client;
    } else {
      console.log('Available methods:', arkivSDK);
    }
    
  } catch (error) {
    console.error('Arkiv SDK integration test failed:', error);
    
    // If Arkiv isn't available or configured, create a mock for development
    return createMockArkivClient();
  }
}

// Mock Arkiv client for development/testing when real client isn't available
function createMockArkivClient() {
  console.log('Creating mock Arkiv client for development');
  
  const mockData = new Map<string, any>();
  const mockSubscriptions = new Map<string, Function[]>();
  
  return {
    // CRUD operations
    async create(collection: string, data: { id: string; data: any; ttl?: number }) {
      console.log(`Mock CREATE: ${collection}`, data);
      mockData.set(`${collection}:${data.id}`, {
        ...data,
        _created: Date.now(),
        _expires: data.ttl ? Date.now() + data.ttl : null
      });
      return { id: data.id, success: true };
    },
    
    async read(collection: string, id: string) {
      console.log(`Mock READ: ${collection}:${id}`);
      const key = `${collection}:${id}`;
      const data = mockData.get(key);
      
      if (!data) return null;
      
      // Check if expired
      if (data._expires && Date.now() > data._expires) {
        mockData.delete(key);
        return null;
      }
      
      return data;
    },
    
    async update(collection: string, id: string, updates: { data: any; ttl?: number }) {
      console.log(`Mock UPDATE: ${collection}:${id}`, updates);
      const key = `${collection}:${id}`;
      const existing = mockData.get(key);
      
      if (!existing) throw new Error('Not found');
      
      mockData.set(key, {
        ...existing,
        ...updates,
        _updated: Date.now(),
        _expires: updates.ttl ? Date.now() + updates.ttl : existing._expires
      });
      
      return { id, success: true };
    },
    
    async delete(collection: string, id: string) {
      console.log(`Mock DELETE: ${collection}:${id}`);
      return mockData.delete(`${collection}:${id}`);
    },
    
    async query(collection: string, query: any) {
      console.log(`Mock QUERY: ${collection}`, query);
      const results: any[] = [];
      
      for (const [key, value] of mockData.entries()) {
        if (key.startsWith(`${collection}:`)) {
          // Check if expired
          if (value._expires && Date.now() > value._expires) {
            mockData.delete(key);
            continue;
          }
          
          // Simple query matching - would be more sophisticated in real implementation
          if (this.matchesQuery(value.data, query)) {
            results.push(value);
          }
        }
      }
      
      return results.slice(0, query.limit || 50);
    },
    
    matchesQuery(data: any, query: any): boolean {
      if (!query || Object.keys(query).length === 0) return true;
      
      // Simple matching logic
      for (const [key, value] of Object.entries(query)) {
        const dataValue = this.getNestedValue(data, key);
        if (dataValue !== value) return false;
      }
      
      return true;
    },
    
    getNestedValue(obj: any, path: string): any {
      return path.split('.').reduce((current, key) => current?.[key], obj);
    },
    
    // Subscription operations
    async subscribe(channel: string, callback: Function) {
      console.log(`Mock SUBSCRIBE: ${channel}`);
      if (!mockSubscriptions.has(channel)) {
        mockSubscriptions.set(channel, []);
      }
      mockSubscriptions.get(channel)!.push(callback);
      
      return { channel, unsubscribe: () => this.unsubscribe({ channel, callback }) };
    },
    
    async unsubscribe(subscription: { channel: string; callback?: Function }) {
      console.log(`Mock UNSUBSCRIBE: ${subscription.channel}`);
      const callbacks = mockSubscriptions.get(subscription.channel);
      if (callbacks && subscription.callback) {
        const index = callbacks.indexOf(subscription.callback);
        if (index > -1) callbacks.splice(index, 1);
      }
    },
    
    async publish(channel: string, data: any) {
      console.log(`Mock PUBLISH: ${channel}`, data);
      const callbacks = mockSubscriptions.get(channel);
      if (callbacks) {
        callbacks.forEach(callback => {
          try {
            callback(data);
          } catch (error) {
            console.error('Mock subscription callback error:', error);
          }
        });
      }
    },
    
    // TTL management
    startTTLCleanup() {
      // Simulate TTL cleanup every 30 seconds
      setInterval(() => {
        const now = Date.now();
        for (const [key, value] of mockData.entries()) {
          if (value._expires && now > value._expires) {
            console.log(`Mock TTL: Expiring ${key}`);
            mockData.delete(key);
          }
        }
      }, 30000);
    },
    
    // Debug methods
    getMockData() {
      return mockData;
    },
    
    getSubscriptions() {
      return mockSubscriptions;
    }
  };
}

// Initialize and export the client
let arkivClient: any = null;

export async function getArkivClient() {
  if (!arkivClient) {
    // Always use mock client - this is specifically for mock mode
    console.log('🔧 Creating mock Arkiv client for demo mode');
    arkivClient = createMockArkivClient();
    
    // Start TTL cleanup if using mock
    if (arkivClient.startTTLCleanup) {
      arkivClient.startTTLCleanup();
    }
  }
  
  return arkivClient;
}

export { arkivClient };
