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
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-mono font-bold text-gray-900 mb-4">
            [ ARKIV TTL ]
          </h1>
          <p className="text-lg text-gray-600 font-sans">
            Learn entity expiration and extension with Time-To-Live (TTL)
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 space-y-8">
          {/* CREATE Proposal Section */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">
              Create Proposal (2 min TTL)
            </h2>
            <div className="flex gap-4">
              <input
                type="text"
                value={proposalText}
                onChange={(e) => setProposalText(e.target.value)}
                placeholder="Enter your proposal..."
                className="flex-1 p-4 rounded-lg bg-white text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                onClick={createProposal}
                disabled={isLoading || !proposalText.trim()}
                className="px-6 py-3 bg-white border-2 border-orange-500 text-orange-600 hover:bg-orange-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? 'Creating...' : 'Create Proposal'}
              </button>
            </div>
          </div>

          {/* Proposals List */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">
              Active Proposals
            </h2>
            {proposals.length === 0 ? (
              <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg border border-gray-200">
                <p className="font-sans">No proposals yet. Create one above to see TTL in action!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {proposals.map((proposal, index) => (
                  <div
                    key={proposal.entityKey}
                    className={`p-6 rounded-lg border-2 transition-all ${
                      proposal.status === 'expired'
                        ? 'bg-red-50 border-red-200'
                        : proposal.status === 'extended'
                        ? 'bg-green-50 border-green-200'
                        : 'bg-blue-50 border-blue-200'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 font-sans">
                          Proposal #{index + 1}
                        </h3>
                        <p className="text-gray-700 mb-3 font-sans">"{proposal.text}"</p>
                        <a 
                          href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${proposal.entityKey}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-mono text-blue-600 hover:text-blue-800 break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                          title="View on Arkiv Explorer"
                        >
                          View on Explorer: {proposal.entityKey.substring(0, 20)}...
                        </a>
                      </div>
                      <div className="text-right ml-6">
                        <div className={`text-2xl font-bold mb-2 font-mono ${
                          proposal.status === 'expired' ? 'text-red-600' :
                          proposal.status === 'extended' ? 'text-green-600' :
                          'text-blue-600'
                        }`}>
                          {proposal.status === 'expired' ? 'EXPIRED' : formatTime(proposal.timeLeft)}
                        </div>
                        <div className={`text-sm font-medium mb-2 font-sans ${
                          proposal.status === 'expired' ? 'text-red-600' :
                          proposal.status === 'extended' ? 'text-green-600' :
                          'text-blue-600'
                        }`}>
                          {proposal.status.toUpperCase()}
                        </div>
                        {proposal.status === 'active' && (
                          <button
                            onClick={() => extendProposal(proposal.entityKey)}
                            disabled={isLoading}
                            className="px-4 py-2 bg-white border-2 border-blue-500 text-blue-600 hover:bg-blue-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg text-sm font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            Extend +2min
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
          <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
            <h3 className="text-xl font-semibold text-gray-900 mb-4 font-sans">
              How TTL Works
            </h3>
            <ol className="text-gray-700 space-y-3 font-sans">
              <li className="flex items-start">
                <span className="font-mono text-blue-600 mr-3">1.</span>
                <span><strong>CREATE:</strong> Create a proposal with 2-minute TTL</span>
              </li>
              <li className="flex items-start">
                <span className="font-mono text-blue-600 mr-3">2.</span>
                <span><strong>WATCH:</strong> See countdown timer in real-time</span>
              </li>
              <li className="flex items-start">
                <span className="font-mono text-blue-600 mr-3">3.</span>
                <span><strong>EXTEND:</strong> Add more time before expiration</span>
              </li>
              <li className="flex items-start">
                <span className="font-mono text-blue-600 mr-3">4.</span>
                <span><strong>EXPIRE:</strong> Watch entities automatically expire</span>
              </li>
            </ol>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-blue-800 text-sm font-sans">
                <strong>Explore More:</strong> Learn about TTL, entity expiration, and extension in the{' '}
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
            
            <div className="mt-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
              <p className="text-orange-800 font-semibold font-sans">
                <strong>Key Insight:</strong> TTL eliminates the need for manual cleanup!
              </p>
              <p className="text-orange-700 text-sm mt-1 font-sans">
                No more storage bloat - data expires naturally based on your business logic.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
