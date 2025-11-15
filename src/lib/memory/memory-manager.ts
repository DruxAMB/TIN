import { getArkivClient } from '../arkiv/client';
import { AgentMemory, MemoryFilter, MemoryQuery, QueryResult, MemoryConnection } from '@/types/memory';

export class MemoryManager {
  private collectionName = 'agent_memories';
  
  /**
   * CREATE - Store a new memory in Arkiv
   */
  async createMemory(memory: Omit<AgentMemory, 'id'>): Promise<AgentMemory> {
    try {
      console.log('🧠 MemoryManager.createMemory() called:', {
        agentType: memory.agentType,
        type: memory.content.type,
        description: memory.content.description.substring(0, 50) + '...'
      });

      // For real Arkiv client, we'll get the ID from the entityKey
      // For mock client, generate a temporary ID  
      const memoryWithId: AgentMemory = {
        ...memory,
        id: 'temp_' + Date.now() // Temporary ID, will be replaced with entityKey
      };

      console.log('🔍 Getting Arkiv client...');
      console.log('⏰ Timestamp:', Date.now(), 'Thread:', Math.random().toString(36).substr(2, 5));
      
      // Store in Arkiv with TTL
      const client = await getArkivClient();
      console.log('📬 MemoryManager received client at:', Date.now());
      
      console.log('📋 Client received, type:', typeof client, 'hasCreate:', typeof client.create);
      
      // Check if this is the real Arkiv client by looking for getWalletAddress method
      const isRealClient = typeof client.getWalletAddress === 'function';
      console.log('🔍 Client type detected:', isRealClient ? 'REAL ARKIV CLIENT' : 'MOCK CLIENT');
      
      if (isRealClient) {
        console.log('💳 Using wallet:', client.getWalletAddress());
      }
      
      // ONLY proceed if we have the REAL Arkiv client
      if (!isRealClient) {
        throw new Error('🚨 CRITICAL: Only real Arkiv client allowed! Mock client detected but transactions required.');
      }
      
      // Check if client has create method
      if (typeof client.create === 'function') {
        console.log('🚀 Attempting real blockchain transaction...');
        const result = await client.create(this.collectionName, {
          id: memoryWithId.id,
          data: memoryWithId,
          ttl: memory.ttl
        });
        
        // REAL transactions should ALWAYS have txHash
        if (result.txHash) {
          console.log('⛓️ BLOCKCHAIN SUCCESS: Memory stored on Arkiv', { 
            entityKey: result.id,
            txHash: result.txHash,
            explorerUrl: `https://explorer.mendoza.hoodi.arkiv.network/tx/${result.txHash}`
          });
          
          // Update memory with the real entityKey as ID
          memoryWithId.id = result.id;
        } else {
          throw new Error('❌ Real Arkiv transaction succeeded but no txHash returned!');
        }
      } else {
        throw new Error('❌ Client missing create method!');
      }

      return memoryWithId;
    } catch (error) {
      console.error('❌ Failed to create memory:', error);
      throw error;
    }
  }

  /**
   * READ - Retrieve memories with filters
   */
  async getMemories(filters?: MemoryFilter): Promise<AgentMemory[]> {
    try {
      const query = this.buildArkivQuery(filters);
      const client = await getArkivClient();
      const results = await client.query(this.collectionName, query);
      
      return results.map((result: any) => result.data as AgentMemory);
    } catch (error) {
      console.error('Failed to retrieve memories:', error);
      throw error;
    }
  }

  /**
   * READ - Get a specific memory by ID
   */
  async getMemoryById(id: string): Promise<AgentMemory | null> {
    try {
      const client = await getArkivClient();
      const result = await client.read(this.collectionName, id);
      return result ? result.data as AgentMemory : null;
    } catch (error) {
      console.error('Failed to retrieve memory:', error);
      return null;
    }
  }

  /**
   * UPDATE - Update an existing memory
   */
  async updateMemory(id: string, updates: Partial<AgentMemory>): Promise<AgentMemory> {
    try {
      const existing = await this.getMemoryById(id);
      if (!existing) {
        throw new Error(`Memory with id ${id} not found`);
      }

      const updated: AgentMemory = {
        ...existing,
        ...updates,
        metadata: {
          ...existing.metadata,
          ...updates.metadata,
          lastAccessed: Date.now(),
          accessCount: existing.metadata.accessCount + 1
        }
      };

      const client = await getArkivClient();
      await client.update(this.collectionName, id, {
        data: updated,
        ttl: updated.ttl
      });

      return updated;
    } catch (error) {
      console.error('Failed to update memory:', error);
      throw error;
    }
  }

  /**
   * UPDATE - Access a memory (updates access patterns for TTL calculation)
   */
  async accessMemory(id: string): Promise<AgentMemory | null> {
    try {
      const memory = await this.getMemoryById(id);
      if (!memory) return null;

      // Update access patterns
      const updated = await this.updateMemory(id, {
        metadata: {
          ...memory.metadata,
          lastAccessed: Date.now(),
          accessCount: memory.metadata.accessCount + 1
        }
      });

      // Recalculate TTL based on new access patterns
      const newTTL = this.calculateAdaptiveTTL(updated);
      if (newTTL !== updated.ttl) {
        await this.updateMemory(id, { ttl: newTTL });
      }

      return updated;
    } catch (error) {
      console.error('Failed to access memory:', error);
      return null;
    }
  }

  /**
   * DELETE - Remove a memory (typically handled by TTL expiration)
   */
  async deleteMemory(id: string): Promise<boolean> {
    try {
      const client = await getArkivClient();
      await client.delete(this.collectionName, id);
      return true;
    } catch (error) {
      console.error('Failed to delete memory:', error);
      return false;
    }
  }

  /**
   * Link two memories together
   */
  async linkMemories(sourceId: string, targetId: string, connectionType: MemoryConnection['connectionType'], strength: number = 0.5): Promise<void> {
    try {
      const sourceMemory = await this.getMemoryById(sourceId);
      const targetMemory = await this.getMemoryById(targetId);

      if (!sourceMemory || !targetMemory) {
        throw new Error('One or both memories not found');
      }

      // Update source memory to include link
      await this.updateMemory(sourceId, {
        metadata: {
          ...sourceMemory.metadata,
          linkedMemories: [...sourceMemory.metadata.linkedMemories, targetId]
        }
      });

      // Store the connection separately for advanced queries
      const connection: MemoryConnection = {
        id: this.generateId(),
        sourceMemoryId: sourceId,
        targetMemoryId: targetId,
        connectionType,
        strength,
        created: Date.now()
      };

      const client = await getArkivClient();
      await client.create('memory_connections', {
        id: connection.id,
        data: connection,
        ttl: Math.max(sourceMemory.ttl, targetMemory.ttl) // Connection lives as long as memories
      });
    } catch (error) {
      console.error('Failed to link memories:', error);
      throw error;
    }
  }

  /**
   * Advanced semantic search using Arkiv queries
   */
  async semanticSearch(query: MemoryQuery): Promise<QueryResult> {
    try {
      // This will be implemented based on Arkiv's query capabilities
      const arkivQuery = this.buildSemanticQuery(query);
      const client = await getArkivClient();
      const results = await client.query(this.collectionName, arkivQuery);
      
      const memories = results.map((result: any) => result.data as AgentMemory);
      
      // Analyze patterns in results
      const patterns = this.detectPatterns(memories);
      
      return {
        memories,
        totalCount: memories.length,
        patterns,
        suggestions: this.generateQuerySuggestions(memories, query)
      };
    } catch (error) {
      console.error('Semantic search failed:', error);
      throw error;
    }
  }

  /**
   * Calculate adaptive TTL based on memory characteristics and access patterns
   */
  private calculateAdaptiveTTL(memory: AgentMemory): number {
    const baseTimestamp = Date.now();
    const baseTTL = this.getBaseTTL(memory.content.type);
    
    // Access boost: frequently accessed memories live longer
    const accessBoost = Math.min(memory.metadata.accessCount * 0.1, 2.0);
    
    // Confidence multiplier: more confident memories live longer
    const confidenceMultiplier = 0.5 + (memory.content.confidence * 1.5);
    
    // Recency factor: recently accessed memories get a boost
    const timeSinceAccess = baseTimestamp - memory.metadata.lastAccessed;
    const recencyBoost = Math.max(0.5, 1 - (timeSinceAccess / (1000 * 60 * 60 * 24))); // Decay over 24 hours
    
    const finalTTL = baseTTL * confidenceMultiplier * (1 + accessBoost) * recencyBoost;
    
    return Math.max(60000, Math.min(finalTTL, 7 * 24 * 60 * 60 * 1000)); // Between 1 minute and 1 week
  }

  private getBaseTTL(memoryType: string): number {
    const baseTTLs = {
      'observation': 2 * 60 * 60 * 1000,    // 2 hours
      'deduction': 24 * 60 * 60 * 1000,     // 24 hours  
      'pattern': 7 * 24 * 60 * 60 * 1000,   // 1 week
      'contradiction': 30 * 60 * 1000       // 30 minutes (conflicts need quick resolution)
    };
    
    return baseTTLs[memoryType as keyof typeof baseTTLs] || baseTTLs.observation;
  }

  private buildArkivQuery(filters?: MemoryFilter) {
    // Convert our filters to Arkiv query format
    let query: any = {};
    
    if (filters) {
      if (filters.agentType) query['agentType'] = filters.agentType;
      if (filters.memoryType) query['content.type'] = filters.memoryType;
      if (filters.caseId) query['metadata.caseId'] = filters.caseId;
      if (filters.minConfidence) query['content.confidence'] = { $gte: filters.minConfidence };
      if (filters.tags) query['metadata.tags'] = { $in: filters.tags };
    }
    
    return query;
  }

  private buildSemanticQuery(query: MemoryQuery) {
    // Build advanced query for semantic search
    return {
      semantic: query.semantic,
      filters: this.buildArkivQuery(query.filters),
      limit: query.limit || 50,
      sort: { [query.sortBy || 'relevance']: -1 }
    };
  }

  private detectPatterns(memories: AgentMemory[]): string[] {
    // Simple pattern detection - can be enhanced
    const patterns: string[] = [];
    
    // Detect common tags
    const tagFrequency: { [key: string]: number } = {};
    memories.forEach(memory => {
      memory.metadata.tags.forEach(tag => {
        tagFrequency[tag] = (tagFrequency[tag] || 0) + 1;
      });
    });
    
    Object.entries(tagFrequency)
      .filter(([, count]) => count > 1)
      .forEach(([tag, count]) => {
        patterns.push(`Common theme: ${tag} (${count} occurrences)`);
      });
    
    return patterns;
  }

  private generateQuerySuggestions(memories: AgentMemory[], originalQuery: MemoryQuery): string[] {
    // Generate suggested follow-up queries
    const suggestions: string[] = [];
    
    if (memories.length > 0) {
      const allTags = memories.flatMap(m => m.metadata.tags);
      const uniqueTags = [...new Set(allTags)];
      
      uniqueTags.slice(0, 3).forEach(tag => {
        suggestions.push(`Explore "${tag}" related memories`);
      });
    }
    
    return suggestions;
  }

  private generateId(): string {
    return `mem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Export singleton instance
export const memoryManager = new MemoryManager();
