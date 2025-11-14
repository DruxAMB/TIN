// Core memory types for the Temporal Intelligence Network

export type MemoryType = 'observation' | 'deduction' | 'pattern' | 'contradiction';
export type AgentType = 'sherlock' | 'watson' | 'moriarty';

export interface AgentMemory {
  id: string;
  agentId: string;
  agentType: AgentType;
  content: {
    type: MemoryType;
    data: any;
    confidence: number; // 0-1 confidence in this memory
    description: string; // Human-readable description
  };
  metadata: {
    created: number; // timestamp
    lastAccessed: number; // timestamp
    accessCount: number;
    relevanceScore: number; // 0-1 relevance score
    linkedMemories: string[]; // IDs of related memories
    tags: string[];
    caseId?: string; // Which mystery case this relates to
  };
  ttl: number; // Time-to-live in milliseconds
}

export interface MemoryFilter {
  agentType?: AgentType;
  memoryType?: MemoryType;
  caseId?: string;
  minConfidence?: number;
  maxAge?: number; // milliseconds
  tags?: string[];
}

export interface MemoryConnection {
  id: string;
  sourceMemoryId: string;
  targetMemoryId: string;
  connectionType: 'supports' | 'contradicts' | 'relates_to' | 'derives_from';
  strength: number; // 0-1 strength of connection
  created: number;
}

export interface AgentProfile {
  id: string;
  type: AgentType;
  name: string;
  description: string;
  specialties: string[];
  personality: {
    analytical: number; // 0-1
    collaborative: number; // 0-1
    skeptical: number; // 0-1
  };
}

// Mystery/Case related types
export interface Clue {
  id: string;
  content: string;
  category: 'physical' | 'testimonial' | 'circumstantial';
  relevance: number; // 0-1 how relevant this clue is to the solution
  isRedHerring: boolean; // false leads for TTL demonstration
}

export interface Mystery {
  id: string;
  title: string;
  description: string;
  clues: Clue[];
  solution: {
    culprit: string;
    method: string;
    motive: string;
    explanation: string;
  };
  difficulty: 'easy' | 'medium' | 'hard';
}

// Real-time subscription types
export type SubscriptionChannel = 
  | 'memories:global'
  | `memories:agent:${string}`
  | `memories:case:${string}`
  | `memories:topic:${string}`
  | 'memories:urgent'
  | 'memories:conflicts';

export interface MemoryEvent {
  type: 'created' | 'updated' | 'expired' | 'linked' | 'conflict_detected';
  memory: AgentMemory;
  agentId: string;
  timestamp: number;
  channel: SubscriptionChannel;
}

// Query types
export interface MemoryQuery {
  semantic?: string; // Semantic search query
  filters?: MemoryFilter;
  limit?: number;
  sortBy?: 'relevance' | 'created' | 'confidence' | 'lastAccessed';
  includeExpired?: boolean;
}

export interface QueryResult {
  memories: AgentMemory[];
  totalCount: number;
  patterns?: string[]; // Discovered patterns
  suggestions?: string[]; // Suggested related queries
}
