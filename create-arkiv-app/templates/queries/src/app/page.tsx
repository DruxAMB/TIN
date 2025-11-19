'use client';

import { useState } from 'react';
import { createWalletClient, createPublicClient, http } from '@arkiv-network/sdk';
import { privateKeyToAccount } from '@arkiv-network/sdk/accounts';
import { mendoza } from '@arkiv-network/sdk/chains';
import { stringToPayload } from '@arkiv-network/sdk/utils';
import { eq } from '@arkiv-network/sdk/query';

interface Proposal {
  entityKey: string;
  title: string;
  created: number;
}

interface Vote {
  entityKey: string;
  proposalKey: string;
  choice: 'yes' | 'no';
  voter: string;
  timestamp: number;
}

export default function QueriesExample() {
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [selectedProposal, setSelectedProposal] = useState('');
  const [votes, setVotes] = useState<Vote[]>([]);
  const [tallies, setTallies] = useState<{ yes: number; no: number }>({ yes: 0, no: 0 });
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

  // CREATE proposal
  const createProposal = async () => {
    if (!proposalTitle.trim()) return;
    
    setIsLoading(true);
    try {
      const { entityKey, txHash } = await walletClient.createEntity({
        payload: stringToPayload(`Proposal: ${proposalTitle}`),
        contentType: 'text/plain',
        attributes: [
          { key: 'type', value: 'proposal' },
          { key: 'title', value: proposalTitle },
          { key: 'created', value: Date.now().toString() }
        ],
        expiresIn: 3600, // 1 hour
      });

      const newProposal: Proposal = {
        entityKey,
        title: proposalTitle,
        created: Date.now()
      };

      setProposals(prev => [...prev, newProposal]);
      setProposalTitle('');
      console.log('✅ Proposal created:', { entityKey, txHash });
    } catch (error) {
      console.error('❌ Create proposal failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // CAST vote
  const castVote = async (choice: 'yes' | 'no') => {
    if (!selectedProposal) return;

    setIsLoading(true);
    try {
      const { entityKey, txHash } = await walletClient.createEntity({
        payload: stringToPayload(`Vote: ${choice}`),
        contentType: 'text/plain',
        attributes: [
          { key: 'type', value: 'vote' },
          { key: 'proposalKey', value: selectedProposal },
          { key: 'choice', value: choice },
          { key: 'voter', value: 'anonymous' },
          { key: 'timestamp', value: Date.now().toString() }
        ],
        expiresIn: 3600,
      });

      const newVote: Vote = {
        entityKey,
        proposalKey: selectedProposal,
        choice,
        voter: 'anonymous',
        timestamp: Date.now()
      };

      setVotes(prev => [...prev, newVote]);
      console.log('✅ Vote cast:', { entityKey, txHash, choice });
    } catch (error) {
      console.error('❌ Vote failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // QUERY votes for selected proposal
  const queryVotes = async () => {
    if (!selectedProposal) return;

    setIsLoading(true);
    try {
      // Query YES votes
      const yesQuery = await publicClient
        .buildQuery()
        .where([
          eq('type', 'vote'),
          eq('proposalKey', selectedProposal),
          eq('choice', 'yes')
        ])
        .withAttributes(true)
        .withPayload(true)
        .fetch();

      // Query NO votes  
      const noQuery = await publicClient
        .buildQuery()
        .where([
          eq('type', 'vote'),
          eq('proposalKey', selectedProposal),
          eq('choice', 'no')
        ])
        .withAttributes(true)
        .withPayload(true)
        .fetch();

      const yesCount = yesQuery.entities.length;
      const noCount = noQuery.entities.length;

      setTallies({ yes: yesCount, no: noCount });

      // Process all votes for display
      const allVoteEntities = [...yesQuery.entities, ...noQuery.entities];
      const queriedVotes: Vote[] = allVoteEntities.map(entity => {
        const attrs = Object.fromEntries(entity.attributes.map(a => [a.key, String(a.value)]));
        return {
          entityKey: entity.key,
          proposalKey: attrs.proposalKey || '',
          choice: (attrs.choice as 'yes' | 'no') || 'yes',
          voter: attrs.voter || 'anonymous',
          timestamp: parseInt(attrs.timestamp) || Date.now()
        };
      });

      setVotes(queriedVotes);
      console.log('✅ Query results:', { yesCount, noCount, totalVotes: queriedVotes.length });
    } catch (error) {
      console.error('❌ Query failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-900 to-teal-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            � Arkiv Queries Example
          </h1>
          <p className="text-xl text-emerald-200">
            Master advanced queries with a real-time voting board system
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Create Proposal */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 space-y-6">
            <h2 className="text-2xl font-bold text-white">📝 Create Proposal</h2>
            
            <div className="space-y-4">
              <input
                type="text"
                value={proposalTitle}
                onChange={(e) => setProposalTitle(e.target.value)}
                placeholder="Enter proposal title..."
                className="w-full p-4 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                onClick={createProposal}
                disabled={isLoading || !proposalTitle.trim()}
                className="w-full px-6 py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
              >
                {isLoading ? '⏳ Creating...' : '✨ Create Proposal'}
              </button>
            </div>

            {/* Proposals List */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">📋 Proposals ({proposals.length})</h3>
              {proposals.length === 0 ? (
                <p className="text-white/70 text-sm">No proposals yet. Create one above!</p>
              ) : (
                proposals.map((proposal) => (
                  <div
                    key={proposal.entityKey}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedProposal === proposal.entityKey
                        ? 'bg-emerald-900/50 border-emerald-400'
                        : 'bg-white/10 border-white/20 hover:bg-white/20'
                    }`}
                    onClick={() => setSelectedProposal(proposal.entityKey)}
                  >
                    <h4 className="font-semibold text-white">{proposal.title}</h4>
                    <a 
                      href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${proposal.entityKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-400 hover:text-blue-300 font-mono break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                      title="View on Arkiv Explorer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      🔗 {proposal.entityKey.substring(0, 30)}...
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Voting */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 space-y-6">
            <h2 className="text-2xl font-bold text-white">🗳️ Cast Vote</h2>
            
            {!selectedProposal ? (
              <p className="text-white/70">Select a proposal to vote on</p>
            ) : (
              <div className="space-y-4">
                <p className="text-white">
                  Voting on: <strong>{proposals.find(p => p.entityKey === selectedProposal)?.title}</strong>
                </p>
                
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => castVote('yes')}
                    disabled={isLoading}
                    className="px-6 py-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
                  >
                    {isLoading ? '⏳' : '✅ YES'}
                  </button>
                  <button
                    onClick={() => castVote('no')}
                    disabled={isLoading}
                    className="px-6 py-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
                  >
                    {isLoading ? '⏳' : '❌ NO'}
                  </button>
                </div>

                <button
                  onClick={queryVotes}
                  disabled={isLoading}
                  className="w-full px-6 py-4 bg-teal-600 hover:bg-teal-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
                >
                  {isLoading ? '⏳ Querying...' : '🔍 Query All Votes'}
                </button>
              </div>
            )}
          </div>

          {/* Results */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 space-y-6">
            <h2 className="text-2xl font-bold text-white">📊 Live Results</h2>
            
            {selectedProposal ? (
              <div className="space-y-4">
                {/* Vote Tally */}
                <div className="p-4 bg-black/20 rounded-lg">
                  <h3 className="text-lg font-semibold text-white mb-3">Vote Tally</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-green-300">✅ YES</span>
                      <span className="text-green-300 font-bold">{tallies.yes}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-red-300">❌ NO</span>
                      <span className="text-red-300 font-bold">{tallies.no}</span>
                    </div>
                    <div className="border-t border-white/20 pt-2 flex justify-between items-center">
                      <span className="text-white">Total Votes</span>
                      <span className="text-white font-bold">{tallies.yes + tallies.no}</span>
                    </div>
                  </div>
                </div>

                {/* Recent Votes */}
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  <h3 className="text-lg font-semibold text-white">Recent Votes</h3>
                  {votes.length === 0 ? (
                    <p className="text-white/70 text-sm">No votes yet. Cast a vote above!</p>
                  ) : (
                    votes
                      .filter(vote => vote.proposalKey === selectedProposal)
                      .sort((a, b) => b.timestamp - a.timestamp)
                      .slice(0, 10)
                      .map((vote) => (
                        <div
                          key={vote.entityKey}
                          className={`p-3 rounded-lg ${
                            vote.choice === 'yes' ? 'bg-green-900/30' : 'bg-red-900/30'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className={`font-semibold ${
                              vote.choice === 'yes' ? 'text-green-300' : 'text-red-300'
                            }`}>
                              {vote.choice === 'yes' ? '✅ YES' : '❌ NO'}
                            </span>
                            <span className="text-xs text-white/70">
                              {new Date(vote.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <a 
                            href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${vote.entityKey}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-400 hover:text-blue-300 font-mono break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                            title="View on Arkiv Explorer"
                          >
                            🔗 {vote.entityKey.substring(0, 30)}...
                          </a>
                        </div>
                      ))
                  )}
                </div>
              </div>
            ) : (
              <p className="text-white/70">Select a proposal to see results</p>
            )}
          </div>
        </div>

        {/* Query Example */}
        <div className="mt-8 p-6 bg-cyan-900/20 rounded-lg border border-cyan-500/30">
          <h3 className="text-xl font-bold text-cyan-200 mb-3">
            🎯 Advanced Query Magic:
          </h3>
          <pre className="bg-black/30 p-4 rounded text-sm font-mono text-cyan-100 overflow-x-auto">
{`// Query votes with complex filters
const yesVotes = await publicClient.buildQuery()
  .where([
    eq('type', 'vote'),
    eq('proposalKey', selectedProposal),
    eq('choice', 'yes')
  ])
  .withAttributes(true)
  .fetch();

const noVotes = await publicClient.buildQuery()
  .where([
    eq('type', 'vote'),
    eq('proposalKey', selectedProposal), 
    eq('choice', 'no')
  ])
  .withAttributes(true)
  .fetch();`}
          </pre>
          <p className="text-cyan-200 mt-3">
            💡 <strong>Key insight:</strong> Complex queries enable real-time vote tallying without centralized databases!
          </p>
          
          <div className="mt-4 p-3 bg-blue-900/30 rounded-lg border border-blue-500/30">
            <p className="text-blue-200 text-sm">
              📚 <strong>Explore More:</strong> Learn about advanced queries, filtering, and data retrieval in the{' '}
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
