import { createClient, http } from '@arkiv-network/sdk';

// Environment-aware Arkiv client configuration
const ARKIV_NETWORK_URL = process.env.NEXT_PUBLIC_ARKIV_NETWORK_URL || 'https://mendoza.hoodi.arkiv.network/rpc';
const ARKIV_CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_ARKIV_CHAIN_ID || '60138453025');
const USE_MOCK_CLIENT = process.env.NEXT_PUBLIC_USE_MOCK_CLIENT === 'true';

let clientInstance: any = null;

export const getArkivClient = async () => {
  // Check environment variable to allow runtime switching
  const envValue = process.env.NEXT_PUBLIC_USE_MOCK_CLIENT;
  const useMock = envValue !== 'false';
  
  console.log('🔍 Arkiv Client Selection:', {
    envValue,
    useMock,
    willUse: useMock ? 'MOCK' : 'REAL ARKIV'
  });
  
  if (useMock) {
    // Use mock client for development/demo
    console.log('📦 Loading MOCK Arkiv client...');
    const { getArkivClient: getMockClient } = await import('./test-integration');
    return await getMockClient();
  } else {
    // Use real Arkiv client for production
    try {
      console.log('⛓️ Loading REAL Arkiv client...');
      const { getRealArkivClient } = await import('./real-client');
      const client = await getRealArkivClient();
      console.log('✅ Real Arkiv client loaded successfully');
      return client;
    } catch (error) {
      console.error('❌ Failed to initialize real Arkiv client, falling back to mock:', error);
      // Fallback to mock client if real client fails
      const { getArkivClient: getMockClient } = await import('./test-integration');
      return await getMockClient();
    }
  }
};

// Export client for use throughout the app
export default getArkivClient;
