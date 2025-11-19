'use client';

import { useState, useEffect, useRef } from 'react';
import { createWalletClient, createPublicClient, http } from '@arkiv-network/sdk';
import { privateKeyToAccount } from '@arkiv-network/sdk/accounts';
import { mendoza } from '@arkiv-network/sdk/chains';
import { stringToPayload } from '@arkiv-network/sdk/utils';

interface LiveEvent {
  id: string;
  type: 'created' | 'extended';
  entityKey: string;
  content: string;
  timestamp: number;
  attributes: Record<string, string>;
}

export default function SubscriptionsExample() {
  const [message, setMessage] = useState('');
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [extendingKeys, setExtendingKeys] = useState<Set<string>>(new Set());
  const stopSubscriptionRef = useRef<(() => void) | null>(null);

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

  // Start watching for live events
  const startWatching = async () => {
    setIsStarting(true);
    try {
      const stop = await publicClient.subscribeEntityEvents({
        onEntityCreated: async (e) => {
          try {
            // Fetch the full entity to get details
            const entity = await publicClient.getEntity(e.entityKey);
            const attrs = Object.fromEntries(
              entity.attributes.map(a => [a.key, String(a.value)])
            );
            const text = entity.toText();

            // Add to live feed
            const newEvent: LiveEvent = {
              id: `created_${Date.now()}_${Math.random()}`,
              type: 'created',
              entityKey: e.entityKey,
              content: text,
              timestamp: Date.now(),
              attributes: attrs
            };

            setEvents(prev => [newEvent, ...prev].slice(0, 50)); // Keep last 50 events

            console.log('[📡 LIVE] Entity created:', {
              key: e.entityKey,
              content: text,
              type: attrs.type
            });
          } catch (err) {
            console.error('[📡 ERROR] Failed to process created event:', err);
          }
        },

        onEntityExpiresInExtended: (e) => {
          const newEvent: LiveEvent = {
            id: `extended_${Date.now()}_${Math.random()}`,
            type: 'extended',
            entityKey: e.entityKey,
            content: `Extended to block ${e.newExpirationBlock}`,
            timestamp: Date.now(),
            attributes: { action: 'extended', newExpirationBlock: e.newExpirationBlock.toString() }
          };

          setEvents(prev => [newEvent, ...prev].slice(0, 50));

          console.log('[📡 LIVE] Entity extended:', {
            key: e.entityKey,
            newExpiration: e.newExpirationBlock
          });
        },

        onError: (err) => {
          console.error('[📡 ERROR] Subscription error:', err);
        },
      });

      stopSubscriptionRef.current = stop;
      setIsListening(true);
      console.log('📡 Started watching for live events...');
    } catch (error) {
      console.error('❌ Failed to start subscription:', error);
    } finally {
      setIsStarting(false);
    }
  };

  // Stop watching
  const stopWatching = () => {
    if (stopSubscriptionRef.current) {
      stopSubscriptionRef.current();
      stopSubscriptionRef.current = null;
    }
    setIsListening(false);
    console.log('📡 Stopped watching events');
  };

  // Create a test entity
  const createTestEntity = async () => {
    if (!message.trim()) return;

    setIsCreating(true);
    try {
      const { entityKey, txHash } = await walletClient.createEntity({
        payload: stringToPayload(message),
        contentType: 'text/plain',
        attributes: [
          { key: 'type', value: 'test_message' },
          { key: 'created', value: Date.now().toString() },
          { key: 'demo', value: 'subscription_example' }
        ],
        expiresIn: 300, // 5 minutes
      });

      setMessage('');
      console.log('✅ Test entity created:', { entityKey, txHash });
    } catch (error) {
      console.error('❌ Create failed:', error);
    } finally {
      setIsCreating(false);
    }
  };

  // Extend an entity (for testing extend events)
  const extendEntity = async (entityKey: string) => {
    setExtendingKeys(prev => new Set([...prev, entityKey]));
    try {
      const { txHash } = await walletClient.extendEntity({
        entityKey: entityKey as `0x${string}`,
        expiresIn: 300, // Extend by 5 minutes
      });

      console.log('✅ Entity extended:', { entityKey, txHash });
    } catch (error) {
      console.error('❌ Extend failed:', error);
    } finally {
      setExtendingKeys(prev => {
        const newSet = new Set(prev);
        newSet.delete(entityKey);
        return newSet;
      });
    }
  };

  // Clean up subscription on unmount
  useEffect(() => {
    return () => {
      if (stopSubscriptionRef.current) {
        stopSubscriptionRef.current();
      }
    };
  }, []);

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-mono font-bold text-gray-900 mb-4">
            [ ARKIV SUBSCRIPTIONS ]
          </h1>
          <p className="text-lg text-gray-600 font-sans">
            Watch blockchain events happen in real-time with Arkiv subscriptions
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Controls Panel */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">Controls</h2>
            
            {/* Subscription Toggle */}
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                <span className="text-gray-900 font-semibold font-sans">Entity Subscription</span>
                <button
                  onClick={isListening ? stopWatching : startWatching}
                  disabled={isStarting}
                  className={`px-6 py-3 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    isListening
                      ? 'bg-white border-2 border-red-500 text-red-600 hover:bg-red-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400'
                      : 'bg-white border-2 border-green-500 text-green-600 hover:bg-green-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400'
                  }`}
                >
                  {isStarting ? 'Starting...' : isListening ? 'Stop Watching' : 'Start Watching'}
                </button>
              </div>
            </div>

            {/* Create & Watch */}
            <div className="space-y-4">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter test message..."
                className="w-full p-4 rounded-lg bg-white text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                onClick={createTestEntity}
                disabled={isCreating || !message.trim()}
                className="w-full px-6 py-4 bg-white border-2 border-teal-500 text-teal-600 hover:bg-teal-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isCreating ? 'Creating...' : 'Create & Watch'}
              </button>
              
              <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <h3 className="font-semibold text-yellow-800 mb-2 font-sans">How to Use:</h3>
                <ol className="text-sm text-yellow-700 space-y-1 list-decimal list-inside font-sans">
                  <li>Start Watching to begin subscription</li>
                  <li>Create new entities and watch them appear</li>
                  <li>Extend entities to see TTL events</li>
                  <li>Check console for detailed logs</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Live Events Feed */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900 font-sans">Live Events</h2>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-sm text-gray-700 font-sans">
                  {isListening ? 'LIVE' : 'OFFLINE'}
                </span>
              </div>
            </div>

            <div className="h-96 overflow-y-auto space-y-3">
              {events.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-gray-500 font-sans">
                    {isListening ? 'Waiting for events...' : 'Start watching to see live events'}
                  </p>
                  <p className="text-gray-400 text-sm mt-2 font-sans">
                    Create entities to see them appear here instantly!
                  </p>
                </div>
              ) : (
                events.map((event) => (
                  <div
                    key={event.id}
                    className={`p-4 rounded-lg border-l-4 ${
                      event.type === 'created'
                        ? 'bg-green-50 border-green-500'
                        : 'bg-yellow-50 border-yellow-500'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-sm font-semibold font-sans ${
                        event.type === 'created' ? 'text-green-700' : 'text-yellow-700'
                      }`}>
                        {event.type === 'created' ? 'ENTITY CREATED' : 'ENTITY EXTENDED'}
                      </span>
                      <span className="text-xs text-gray-500 font-sans">
                        {formatTimestamp(event.timestamp)}
                      </span>
                    </div>
                    
                    <p className="text-gray-900 font-mono text-sm mb-2 break-all">
                      {event.content}
                    </p>
                    
                    <div className="flex justify-between items-center">
                      <a 
                        href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${event.entityKey}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 font-mono break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                        title="View on Arkiv Explorer"
                      >
                        View on Explorer: {event.entityKey.substring(0, 15)}...
                      </a>
                      {event.type === 'created' && event.attributes.type === 'test_message' && (
                        <button
                          onClick={() => extendEntity(event.entityKey)}
                          disabled={extendingKeys.has(event.entityKey)}
                          className="px-3 py-1 bg-white border-2 border-yellow-500 text-yellow-600 hover:bg-yellow-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded text-xs font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          {extendingKeys.has(event.entityKey) ? 'Extending...' : 'Extend'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Technical Details */}
        <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 mb-4 font-sans">
            Subscription Code
          </h3>
          <pre className="bg-gray-100 p-4 rounded text-sm font-mono text-gray-900 overflow-x-auto border">
{`const stop = await publicClient.subscribeEntityEvents({
  onEntityCreated: async (e) => {
    const entity = await publicClient.getEntity(e.entityKey);
    console.log('New entity:', entity.toText());
  },
  onEntityExpiresInExtended: (e) => {
    console.log('Extended:', e.entityKey);
  },
  onError: (err) => console.error('Error:', err)
});`}
          </pre>
          <p className="text-gray-700 mt-3 font-sans">
            <strong>Real-time blockchain events</strong> - no polling needed!
          </p>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-blue-800 text-sm font-sans">
              <strong>Explore More:</strong> Learn about real-time subscriptions and event streaming in the{' '}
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
  );
}
