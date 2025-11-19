'use client';

import { useState, useEffect } from 'react';
import { createWalletClient, createPublicClient, http } from '@arkiv-network/sdk';
import { privateKeyToAccount } from '@arkiv-network/sdk/accounts';
import { mendoza } from '@arkiv-network/sdk/chains';
import { stringToPayload } from '@arkiv-network/sdk/utils';

interface Proposal {
  entityKey: string;
  text: string;
  timeLeft: number;
  status: 'active' | 'expired' | 'extended';
}

export default function TTLExample() {
  const [proposalText, setProposalText] = useState('');
  const [proposals, setProposals] = useState<Proposal[]>([]);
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

  // CREATE proposal with TTL
  const createProposal = async () => {
    if (!proposalText.trim()) return;
    
    setIsLoading(true);
    try {
      const { entityKey, txHash } = await walletClient.createEntity({
        payload: stringToPayload(`Proposal: ${proposalText}`),
        contentType: 'text/plain',
        attributes: [
          { key: 'type', value: 'proposal' },
          { key: 'status', value: 'open' },
          { key: 'created', value: Date.now().toString() },
        ],
        expiresIn: 120, // 2 minutes for demo
      });

      const newProposal: Proposal = {
        entityKey,
        text: proposalText,
        timeLeft: 120,
        status: 'active'
      };

      setProposals(prev => [...prev, newProposal]);
      setProposalText('');
      console.log('✅ Proposal created:', { entityKey, txHash });
    } catch (error) {
      console.error('❌ Create failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // EXTEND proposal TTL
  const extendProposal = async (entityKey: string) => {
    setIsLoading(true);
    try {
      const { txHash } = await walletClient.extendEntity({
        entityKey: entityKey as `0x${string}`,
        expiresIn: 120, // Extend by 2 minutes
      });

      setProposals(prev => prev.map(p => 
        p.entityKey === entityKey 
          ? { ...p, timeLeft: 120, status: 'extended' as const }
          : p
      ));

      console.log('✅ Proposal extended:', { entityKey, txHash });
    } catch (error) {
      console.error('❌ Extend failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Check proposal status
  const checkProposal = async (entityKey: string) => {
    try {
      const entity = await publicClient.getEntity(entityKey as `0x${string}`);
      return entity ? 'active' : 'expired';
    } catch (error) {
      return 'expired';
    }
  };

  // Update countdown timers
  useEffect(() => {
    const interval = setInterval(() => {
      setProposals(prev => prev.map(proposal => {
        const newTimeLeft = Math.max(0, proposal.timeLeft - 1);
        const newStatus = newTimeLeft === 0 ? 'expired' : proposal.status;
        
        return {
          ...proposal,
          timeLeft: newTimeLeft,
          status: newStatus
        };
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-900 to-red-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            ⏰ Arkiv TTL Example
          </h1>
          <p className="text-xl text-orange-200">
            Learn entity expiration and extension with Time-To-Live (TTL)
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 space-y-8">
          {/* CREATE Proposal Section */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white flex items-center">
              📝 Create Proposal (2 min TTL)
            </h2>
            <div className="flex gap-4">
              <input
                type="text"
                value={proposalText}
                onChange={(e) => setProposalText(e.target.value)}
                placeholder="Enter your proposal..."
                className="flex-1 p-4 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
              <button
                onClick={createProposal}
                disabled={isLoading || !proposalText.trim()}
                className="px-8 py-4 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
              >
                {isLoading ? '⏳ Creating...' : '✨ Create Proposal'}
              </button>
            </div>
          </div>

          {/* Proposals List */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white flex items-center">
              📋 Active Proposals
            </h2>
            {proposals.length === 0 ? (
              <div className="text-center py-8 text-white/70">
                No proposals yet. Create one above to see TTL in action!
              </div>
            ) : (
              <div className="space-y-4">
                {proposals.map((proposal, index) => (
                  <div
                    key={proposal.entityKey}
                    className={`p-6 rounded-lg border-2 transition-all ${
                      proposal.status === 'expired'
                        ? 'bg-red-900/30 border-red-500/50'
                        : proposal.status === 'extended'
                        ? 'bg-green-900/30 border-green-500/50'
                        : 'bg-blue-900/30 border-blue-500/50'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-white mb-2">
                          Proposal #{index + 1}
                        </h3>
                        <p className="text-white/90 mb-3">"{proposal.text}"</p>
                        <a 
                          href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${proposal.entityKey}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-mono text-blue-400 hover:text-blue-300 break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                          title="View on Arkiv Explorer"
                        >
                          🔗 Key: {proposal.entityKey}
                        </a>
                      </div>
                      <div className="text-right ml-4">
                        <div className={`text-2xl font-bold mb-2 ${
                          proposal.status === 'expired' ? 'text-red-400' :
                          proposal.status === 'extended' ? 'text-green-400' :
                          'text-blue-400'
                        }`}>
                          {proposal.status === 'expired' ? '⏱️ EXPIRED' : formatTime(proposal.timeLeft)}
                        </div>
                        <div className={`text-sm font-semibold ${
                          proposal.status === 'expired' ? 'text-red-300' :
                          proposal.status === 'extended' ? 'text-green-300' :
                          'text-blue-300'
                        }`}>
                          {proposal.status.toUpperCase()}
                        </div>
                        {proposal.status === 'active' && (
                          <button
                            onClick={() => extendProposal(proposal.entityKey)}
                            disabled={isLoading}
                            className="mt-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-500 text-white rounded text-sm font-medium transition-colors"
                          >
                            🔄 Extend +2min
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="mt-12 p-6 bg-yellow-900/20 rounded-lg border border-yellow-500/30">
            <h3 className="text-xl font-bold text-yellow-200 mb-3">
              🎯 How TTL Works:
            </h3>
            <ol className="text-yellow-100 space-y-2">
              <li>1. <strong>CREATE:</strong> Create a proposal with 2-minute TTL</li>
              <li>2. <strong>WATCH:</strong> See countdown timer in real-time</li>
              <li>3. <strong>EXTEND:</strong> Add more time before expiration</li>
              <li>4. <strong>EXPIRE:</strong> Watch entities automatically expire</li>
            </ol>
            
            <div className="mt-4 p-3 bg-blue-900/30 rounded-lg border border-blue-500/30">
              <p className="text-blue-200 text-sm">
                📚 <strong>Explore More:</strong> Learn about TTL, entity expiration, and extension in the{' '}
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
            <div className="mt-4 p-4 bg-orange-800/30 rounded">
              <p className="text-orange-200 font-semibold">
                💡 <strong>Key Insight:</strong> TTL eliminates the need for manual cleanup!
              </p>
              <p className="text-orange-100 text-sm mt-1">
                No more storage bloat - data expires naturally based on your business logic.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
