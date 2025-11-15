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
    willUse: useMock ? 'MOCK' : 'REAL ARKIV',
    callTime: Date.now(),
    callId: Math.random().toString(36).substr(2, 5)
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
      const realClientModule = await import('./real-client');
      console.log('📦 Real client module imported:', typeof realClientModule.getRealArkivClient);
      
      const client = await realClientModule.getRealArkivClient();
      console.log('✅ Real Arkiv client loaded successfully');
      console.log('🔍 Real client methods:', {
        hasCreate: typeof client.create,
        hasWallet: typeof client.getWalletAddress,
        hasHealth: typeof client.healthCheck
      });
      
      return client;
    } catch (error) {
      console.error('❌ CRITICAL: Real Arkiv client failed to load!');
      console.error('❌ Error details:', error);
      console.error('❌ Falling back to mock client');
      
      // Fallback to mock client if real client fails
      const { getArkivClient: getMockClient } = await import('./test-integration');
      return await getMockClient();
    }
  }
};

// Export client for use throughout the app
export default getArkivClient;
