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
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-mono font-bold text-gray-900 mb-4">
            [ ARKIV CRUD ]
          </h1>
          <p className="text-lg text-gray-600 font-sans">
            Learn basic Create and Read operations with Arkiv blockchain
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 space-y-8">
          {/* CREATE Section */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">
              CREATE - Store Data
            </h2>
            <div className="flex gap-4">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter your message..."
                className="flex-1 p-4 rounded-lg bg-white text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                onClick={createEntity}
                disabled={isLoading || !message.trim()}
                className="px-6 py-3 bg-white border-2 border-blue-500 text-blue-600 hover:bg-blue-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? 'Creating...' : 'Create Entity'}
              </button>
            </div>
            {entityKey && (
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-green-800 font-sans mb-2">
                  <strong>Entity Created!</strong>
                </p>
                <a 
                  href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${entityKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-mono text-blue-600 hover:text-blue-800 break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                  title="View on Arkiv Explorer"
                >
                  View on Explorer: {entityKey}
                </a>
              </div>
            )}
          </div>

          {/* READ Section */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">
              READ - Retrieve Data
            </h2>
            <button
              onClick={readEntity}
              disabled={isLoading || !entityKey}
              className="px-6 py-3 bg-white border-2 border-purple-500 text-purple-600 hover:bg-purple-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {isLoading ? 'Reading...' : 'Read Entity'}
            </button>
            {retrievedData && (
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <p className="text-purple-800 font-sans mb-3">
                  <strong>Retrieved Data:</strong>
                </p>
                <p className="text-gray-900 bg-gray-100 p-3 rounded font-mono border">
                  "{retrievedData}"
                </p>
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
            <h3 className="text-xl font-semibold text-gray-900 mb-4 font-sans">
              How it Works
            </h3>
            <ol className="text-gray-700 space-y-3 font-sans">
              <li className="flex items-start">
                <span className="font-mono text-blue-600 mr-3">1.</span>
                <span><strong>CREATE:</strong> Store your message on Arkiv blockchain</span>
              </li>
              <li className="flex items-start">
                <span className="font-mono text-blue-600 mr-3">2.</span>
                <span><strong>READ:</strong> Retrieve the stored data using the entity key</span>
              </li>
              <li className="flex items-start">
                <span className="font-mono text-blue-600 mr-3">3.</span>
                <span><strong>EXPLORE:</strong> Click the entity key to view on Arkiv Explorer</span>
              </li>
            </ol>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-blue-800 text-sm font-sans">
                <strong>Explore More:</strong> Learn about CRUD operations and entity management in the{' '}
                <a 
                  href="https://arkiv.network/docs#overview"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline decoration-dotted hover:decoration-solid transition-colors"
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
