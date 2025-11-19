'use client';

import { useState } from 'react';
import { createWalletClient, createPublicClient, http } from '@arkiv-network/sdk';
import { privateKeyToAccount } from '@arkiv-network/sdk/accounts';
import { mendoza } from '@arkiv-network/sdk/chains';
import { stringToPayload } from '@arkiv-network/sdk/utils';

export default function CRUDExample() {
  const [message, setMessage] = useState('');
  const [entityKey, setEntityKey] = useState('');
  const [retrievedData, setRetrievedData] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Initialize Arkiv clients
  const privateKey = process.env.NEXT_PUBLIC_PRIVATE_KEY || process.env.NEXT_PUBLIC_ARKIV_PRIVATE_KEY;
  
  if (!privateKey) {
    throw new Error('Missing NEXT_PUBLIC_PRIVATE_KEY or NEXT_PUBLIC_ARKIV_PRIVATE_KEY in environment variables');
  }

  const walletClient = createWalletClient({
    chain: mendoza,
    transport: http(),
    account: privateKeyToAccount(privateKey as `0x${string}`),
  });

  const publicClient = createPublicClient({
    chain: mendoza,
    transport: http(),
  });

  // CREATE - Store data on Arkiv
  const createEntity = async () => {
    if (!message.trim()) return;
    
    setIsLoading(true);
    try {
      const { entityKey: newEntityKey, txHash } = await walletClient.createEntity({
        payload: stringToPayload(message),
        contentType: 'text/plain',
        attributes: [
          { key: 'type', value: 'message' },
          { key: 'created', value: Date.now().toString() }
        ],
        expiresIn: 3600, // 1 hour
      });

      setEntityKey(newEntityKey);
      console.log('✅ Entity created:', { entityKey: newEntityKey, txHash });
    } catch (error) {
      console.error('❌ Create failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // READ - Retrieve data from Arkiv
  const readEntity = async () => {
    if (!entityKey) return;

    setIsLoading(true);
    try {
      const entity = await publicClient.getEntity(entityKey as `0x${string}`);
      const text = entity?.toText() || 'Entity not found or expired';
      setRetrievedData(text);
      console.log('✅ Entity retrieved:', entity);
    } catch (error) {
      console.error('❌ Read failed:', error);
      setRetrievedData('Error reading entity');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            🔄 Arkiv CRUD Example
          </h1>
          <p className="text-xl text-blue-200">
            Learn basic Create and Read operations with Arkiv blockchain
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 space-y-8">
          {/* CREATE Section */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white flex items-center">
              📝 CREATE - Store Data
            </h2>
            <div className="flex gap-4">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter your message..."
                className="flex-1 p-4 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                onClick={createEntity}
                disabled={isLoading || !message.trim()}
                className="px-8 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
              >
                {isLoading ? '⏳ Creating...' : '✨ Create Entity'}
              </button>
            </div>
            {entityKey && (
              <div className="p-4 bg-green-900/30 rounded-lg border border-green-500/30">
                <p className="text-green-200">
                  ✅ <strong>Entity Created!</strong>
                </p>
                <a 
                  href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${entityKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-mono text-green-300 hover:text-green-200 break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                  title="View on Arkiv Explorer"
                >
                  🔗 Key: {entityKey}
                </a>
              </div>
            )}
          </div>

          {/* READ Section */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white flex items-center">
              📖 READ - Retrieve Data
            </h2>
            <button
              onClick={readEntity}
              disabled={isLoading || !entityKey}
              className="px-8 py-4 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
            >
              {isLoading ? '⏳ Reading...' : '🔍 Read Entity'}
            </button>
            {retrievedData && (
              <div className="p-4 bg-purple-900/30 rounded-lg border border-purple-500/30">
                <p className="text-purple-200">
                  📖 <strong>Retrieved Data:</strong>
                </p>
                <p className="text-white bg-black/30 p-3 rounded font-mono">
                  "{retrievedData}"
                </p>
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="mt-12 p-6 bg-yellow-900/20 rounded-lg border border-yellow-500/30">
            <h3 className="text-xl font-bold text-yellow-200 mb-3">
              🎯 How it Works:
            </h3>
            <ol className="text-yellow-100 space-y-2">
              <li><strong>1. CREATE:</strong> Store your message on Arkiv blockchain</li>
              <li><strong>2. READ:</strong> Retrieve the stored data using the entity key</li>
              <li><strong>3. EXPLORE:</strong> Click the entity key to view on Arkiv Explorer</li>
            </ol>
            
            <div className="mt-4 p-3 bg-blue-900/30 rounded-lg border border-blue-500/30">
              <p className="text-blue-200 text-sm">
                📚 <strong>Explore More:</strong> Learn about CRUD operations and entity management in the{' '}
                <a 
                  href="https://arkiv.network/docs#overview"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-300 hover:text-blue-200 underline decoration-dotted hover:decoration-solid transition-colors"
                >
                  official Arkiv documentation
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
