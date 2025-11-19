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
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-mono font-bold text-gray-900 mb-4">
            [ ARKIV QUERIES ]
          </h1>
          <p className="text-lg text-gray-600 font-sans">
            Master advanced queries with a real-time voting board system
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Create Proposal */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">Create Proposal</h2>
            
            <div className="space-y-4">
              <input
                type="text"
                value={proposalTitle}
                onChange={(e) => setProposalTitle(e.target.value)}
                placeholder="Enter proposal title..."
                className="w-full p-4 rounded-lg bg-white text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                onClick={createProposal}
                disabled={isLoading || !proposalTitle.trim()}
                className="w-full px-6 py-4 bg-white border-2 border-emerald-500 text-emerald-600 hover:bg-emerald-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? 'Creating...' : 'Create Proposal'}
              </button>
            </div>

            {/* Proposals List */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-900 font-sans">Proposals ({proposals.length})</h3>
              {proposals.length === 0 ? (
                <p className="text-gray-500 text-sm font-sans">No proposals yet. Create one above!</p>
              ) : (
                proposals.map((proposal) => (
                  <div
                    key={proposal.entityKey}
                    className={`p-3 rounded-b-2xl border-b-4 cursor-pointer transition-colors ${
                      selectedProposal === proposal.entityKey
                        ? 'bg-emerald-50 border-emerald-400'
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                    }`}
                    onClick={() => setSelectedProposal(proposal.entityKey)}
                  >
                    <h4 className="font-semibold text-gray-900 font-sans">{proposal.title}</h4>
                    <a 
                      href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${proposal.entityKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:text-blue-800 font-mono break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                      title="View on Arkiv Explorer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View on Explorer: {proposal.entityKey.substring(0, 20)}...
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Voting */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">Cast Vote</h2>
            
            {!selectedProposal ? (
              <p className="text-gray-500 font-sans">Select a proposal to vote on</p>
            ) : (
              <div className="space-y-4">
                <p className="text-gray-900 font-sans">
                  Voting on: <strong>{proposals.find(p => p.entityKey === selectedProposal)?.title}</strong>
                </p>
                
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => castVote('yes')}
                    disabled={isLoading}
                    className="px-6 py-4 bg-white border-2 border-green-500 text-green-600 hover:bg-green-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isLoading ? 'Voting...' : 'YES'}
                  </button>
                  <button
                    onClick={() => castVote('no')}
                    disabled={isLoading}
                    className="px-6 py-4 bg-white border-2 border-red-500 text-red-600 hover:bg-red-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isLoading ? 'Voting...' : 'NO'}
                  </button>
                </div>

                <button
                  onClick={queryVotes}
                  disabled={isLoading}
                  className="w-full px-6 py-4 bg-white border-2 border-teal-500 text-teal-600 hover:bg-teal-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Querying...' : 'Query All Votes'}
                </button>
              </div>
            )}
          </div>

          {/* Results */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">Live Results</h2>
            
            {selectedProposal ? (
              <div className="space-y-4">
                {/* Vote Tally */}
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 font-sans">Vote Tally</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-green-600 font-sans">YES</span>
                      <span className="text-green-600 font-bold font-mono">{tallies.yes}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-red-600 font-sans">NO</span>
                      <span className="text-red-600 font-bold font-mono">{tallies.no}</span>
                    </div>
                    <div className="border-t border-gray-300 pt-2 flex justify-between items-center">
                      <span className="text-gray-900 font-sans">Total Votes</span>
                      <span className="text-gray-900 font-bold font-mono">{tallies.yes + tallies.no}</span>
                    </div>
                  </div>
                </div>

                {/* Recent Votes */}
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  <h3 className="text-lg font-semibold text-gray-900 font-sans">Recent Votes</h3>
                  {votes.length === 0 ? (
                    <p className="text-gray-500 text-sm font-sans">No votes yet. Cast a vote above!</p>
                  ) : (
                    votes
                      .filter(vote => vote.proposalKey === selectedProposal)
                      .sort((a, b) => b.timestamp - a.timestamp)
                      .slice(0, 10)
                      .map((vote) => (
                        <div
                          key={vote.entityKey}
                          className={`p-3 rounded-lg border ${
                            vote.choice === 'yes' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className={`font-semibold font-sans ${
                              vote.choice === 'yes' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {vote.choice === 'yes' ? 'YES' : 'NO'}
                            </span>
                            <span className="text-xs text-gray-500 font-sans">
                              {new Date(vote.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <a 
                            href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${vote.entityKey}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:text-blue-800 font-mono break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                            title="View on Arkiv Explorer"
                          >
                            View on Explorer: {vote.entityKey.substring(0, 20)}...
                          </a>
                        </div>
                      ))
                  )}
                </div>
              </div>
            ) : (
              <p className="text-gray-500 font-sans">Select a proposal to see results</p>
            )}
          </div>
        </div>

        {/* Query Example */}
        <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 mb-4 font-sans">
            Advanced Query Magic
          </h3>
          <pre className="bg-gray-100 p-4 rounded text-sm font-mono text-gray-900 overflow-x-auto border">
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
          <p className="text-gray-700 mt-3 font-sans">
            <strong>Key insight:</strong> Complex queries enable real-time vote tallying without centralized databases!
          </p>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-blue-800 text-sm font-sans">
              <strong>Explore More:</strong> Learn about advanced queries, filtering, and data retrieval in the{' '}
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
