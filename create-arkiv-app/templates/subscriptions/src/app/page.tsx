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
  const [isLoading, setIsLoading] = useState(false);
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
    setIsLoading(true);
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
      setIsLoading(false);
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

    setIsLoading(true);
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
      setIsLoading(false);
    }
  };

  // Extend an entity (for testing extend events)
  const extendEntity = async (entityKey: string) => {
    setIsLoading(true);
    try {
      const { txHash } = await walletClient.extendEntity({
        entityKey: entityKey as `0x${string}`,
        expiresIn: 300, // Extend by 5 minutes
      });

      console.log('✅ Entity extended:', { entityKey, txHash });
    } catch (error) {
      console.error('❌ Extend failed:', error);
    } finally {
      setIsLoading(false);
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
    <div className="min-h-screen bg-gradient-to-br from-green-900 to-teal-900 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            📡 Arkiv Subscriptions Example
          </h1>
          <p className="text-xl text-green-200">
            Watch blockchain events happen in real-time with Arkiv subscriptions
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Controls Panel */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 space-y-6">
            <h2 className="text-2xl font-bold text-white">🎛️ Controls</h2>
            
            {/* Subscription Toggle */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">📡 Live Subscription</h3>
              <button
                onClick={isListening ? stopWatching : startWatching}
                disabled={isLoading}
                className={`w-full px-6 py-4 rounded-lg font-semibold transition-colors ${
                  isListening 
                    ? 'bg-red-600 hover:bg-red-700 text-white' 
                    : 'bg-green-600 hover:bg-green-700 text-white'
                } disabled:bg-gray-500`}
              >
                {isLoading ? '⏳ Processing...' : 
                 isListening ? '🛑 Stop Watching' : '📡 Start Watching'}
              </button>
              <p className="text-sm text-green-200">
                {isListening ? '✅ Listening for live events...' : '❌ Not listening'}
              </p>
            </div>

            {/* Create Test Entity */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">✨ Create Test Entity</h3>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter test message..."
                className="w-full p-4 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-green-400"
              />
              <button
                onClick={createTestEntity}
                disabled={isLoading || !message.trim()}
                className="w-full px-6 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
              >
                {isLoading ? '⏳ Creating...' : '🚀 Create & Watch'}
              </button>
            </div>

            {/* Instructions */}
            <div className="p-4 bg-yellow-900/20 rounded-lg border border-yellow-500/30">
              <h4 className="font-bold text-yellow-200 mb-2">🎯 How to Use:</h4>
              <ol className="text-yellow-100 text-sm space-y-1">
                <li>1. <strong>Start Watching</strong> to begin subscription</li>
                <li>2. <strong>Create entities</strong> and see them appear live</li>
                <li>3. <strong>Extend entities</strong> to see extension events</li>
                <li>4. <strong>Check console</strong> for detailed logs</li>
              </ol>
            </div>
          </div>

          {/* Live Events Feed */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">🔴 Live Events</h2>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-green-400' : 'bg-red-400'}`}></div>
                <span className="text-sm text-white">
                  {isListening ? 'LIVE' : 'OFFLINE'}
                </span>
              </div>
            </div>

            <div className="h-96 overflow-y-auto space-y-3">
              {events.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-white/70">
                    {isListening ? 'Waiting for events...' : 'Start watching to see live events'}
                  </p>
                  <p className="text-white/50 text-sm mt-2">
                    Create entities to see them appear here instantly!
                  </p>
                </div>
              ) : (
                events.map((event) => (
                  <div
                    key={event.id}
                    className={`p-4 rounded-lg border-l-4 animate-fade-in ${
                      event.type === 'created'
                        ? 'bg-green-900/30 border-green-400'
                        : 'bg-yellow-900/30 border-yellow-400'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-sm font-semibold ${
                        event.type === 'created' ? 'text-green-300' : 'text-yellow-300'
                      }`}>
                        {event.type === 'created' ? '✨ ENTITY CREATED' : '🔄 ENTITY EXTENDED'}
                      </span>
                      <span className="text-xs text-white/70">
                        {formatTimestamp(event.timestamp)}
                      </span>
                    </div>
                    
                    <p className="text-white font-mono text-sm mb-2 break-all">
                      {event.content}
                    </p>
                    
                    <div className="flex justify-between items-center">
                      <a 
                        href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${event.entityKey}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300 font-mono break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                        title="View on Arkiv Explorer"
                      >
                        🔗 {event.entityKey.substring(0, 20)}...
                      </a>
                      {event.type === 'created' && event.attributes.type === 'test_message' && (
                        <button
                          onClick={() => extendEntity(event.entityKey)}
                          disabled={isLoading}
                          className="px-3 py-1 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-500 text-white rounded text-xs transition-colors"
                        >
                          🔄 Extend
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
        <div className="mt-8 p-6 bg-blue-900/20 rounded-lg border border-blue-500/30">
          <h3 className="text-xl font-bold text-blue-200 mb-3">
            🔧 Subscription Code:
          </h3>
          <pre className="bg-black/30 p-4 rounded text-sm font-mono text-blue-100 overflow-x-auto">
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
          <p className="text-blue-200 mt-3">
            💡 <strong>Real-time blockchain events</strong> - no polling needed!
          </p>
          
          <div className="mt-4 p-3 bg-blue-900/30 rounded-lg border border-blue-500/30">
            <p className="text-blue-200 text-sm">
              📚 <strong>Explore More:</strong> Learn about real-time subscriptions and event streaming in the{' '}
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
  );
}
