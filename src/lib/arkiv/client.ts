import { createClient, http } from '@arkiv-network/sdk';

// Environment-aware Arkiv client configuration
const ARKIV_NETWORK_URL = process.env.NEXT_PUBLIC_ARKIV_NETWORK_URL || 'https://mendoza.hoodi.arkiv.network/rpc';
const ARKIV_CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_ARKIV_CHAIN_ID || '60138453025');
const USE_MOCK_CLIENT = process.env.NEXT_PUBLIC_USE_MOCK_CLIENT === 'true';

let clientInstance: any = null;

export const getArkivClient = async () => {
  if (clientInstance) return clientInstance;
  
  if (USE_MOCK_CLIENT) {
    // Use mock client for development/demo
    const { getArkivClient: getMockClient } = await import('./test-integration');
    clientInstance = await getMockClient();
  } else {
    // Use real Arkiv client for production
    clientInstance = createClient({
      transport: http(ARKIV_NETWORK_URL)
    });
    
    console.log('✅ Connected to Arkiv Mendoza Testnet:', ARKIV_NETWORK_URL);
  }
  
  return clientInstance;
};

// Export client for use throughout the app
export default getArkivClient;
