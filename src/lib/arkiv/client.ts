import { createClient, http } from '@arkiv-network/sdk';

// Environment-aware Arkiv client configuration
const ARKIV_NETWORK_URL = process.env.NEXT_PUBLIC_ARKIV_NETWORK_URL || 'https://mendoza.hoodi.arkiv.network/rpc';
const ARKIV_CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_ARKIV_CHAIN_ID || '60138453025');
const USE_MOCK_CLIENT = process.env.NEXT_PUBLIC_USE_MOCK_CLIENT === 'true';

let clientInstance: any = null;

export const getArkivClient = async () => {
  // Always check environment variable to allow runtime switching
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK_CLIENT === 'true';
  
  console.log('🔍 Environment check:', {
    NEXT_PUBLIC_USE_MOCK_CLIENT: process.env.NEXT_PUBLIC_USE_MOCK_CLIENT,
    useMock: useMock
  });
  
  if (useMock) {
    console.log('🔧 Using mock Arkiv client for demo');
    // Use mock client for development/demo
    const { getArkivClient: getMockClient } = await import('./test-integration');
    return await getMockClient();
  } else {
    console.log('🌐 Using real Arkiv client - this should not happen in demo mode!');
    // Use real Arkiv client for production
    if (!clientInstance) {
      clientInstance = createClient({
        transport: http(ARKIV_NETWORK_URL)
      });
      console.log('✅ Connected to Arkiv Mendoza Testnet:', ARKIV_NETWORK_URL);
    }
    return clientInstance;
  }
};

// Export client for use throughout the app
export default getArkivClient;
