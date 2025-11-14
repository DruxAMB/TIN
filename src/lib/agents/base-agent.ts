import { AgentMemory, AgentProfile, Clue, Mystery, MemoryType } from '@/types/memory';
import { memoryManager } from '../memory/memory-manager';
import { subscriptionManager } from '../memory/subscription-manager';

export abstract class DetectiveAgent {
  protected profile: AgentProfile;
  protected currentCase?: Mystery;

  constructor(profile: AgentProfile) {
    this.profile = profile;
    this.setupSubscriptions();
  }

  /**
   * Analyze a clue and generate memories
   */
  abstract analyzeClue(clue: Clue, caseId: string): Promise<AgentMemory[]>;

  /**
   * React to another agent's memory
   */
  abstract reactToMemory(memory: AgentMemory): Promise<AgentMemory[]>;

  /**
   * Resolve conflicts between memories
   */
  abstract resolveConflict(memory: AgentMemory, conflictingMemoryId: string): Promise<AgentMemory[]>;

  /**
   * Set up subscriptions for real-time collaboration
   */
  private setupSubscriptions(): void {
    // Subscribe to global memory events
    subscriptionManager.subscribe('memories:global', (event) => {
      if (event.agentId !== this.profile.id) {
        this.handleExternalMemoryEvent(event);
      }
    });

    // Subscribe to agent-specific channel
    subscriptionManager.subscribe(`memories:agent:${this.profile.id}`, (event) => {
      this.handleAgentSpecificEvent(event);
    });

    // Subscribe to conflict alerts
    subscriptionManager.subscribe('memories:conflicts', (event) => {
      this.handleConflictEvent(event);
    });
  }

  /**
   * Create and store a memory
   */
  protected async createMemory(
    type: MemoryType,
    data: any,
    confidence: number,
    description: string,
    tags: string[] = [],
    caseId?: string
  ): Promise<AgentMemory> {
    const memory: Omit<AgentMemory, 'id'> = {
      agentId: this.profile.id,
      agentType: this.profile.type,
      content: {
        type,
        data,
        confidence,
        description
      },
      metadata: {
        created: Date.now(),
        lastAccessed: Date.now(),
        accessCount: 1,
        relevanceScore: confidence,
        linkedMemories: [],
        tags: [...tags, this.profile.type],
        caseId
      },
      ttl: this.calculateInitialTTL(type, confidence)
    };

    const savedMemory = await memoryManager.createMemory(memory);
    
    // Publish creation event
    await subscriptionManager.publishMemoryCreated(savedMemory);
    
    return savedMemory;
  }

  /**
   * Retrieve memories with filters
   */
  protected async getRelevantMemories(caseId?: string, tags?: string[]): Promise<AgentMemory[]> {
    return await memoryManager.getMemories({
      agentType: this.profile.type,
      caseId,
      tags
    });
  }

  /**
   * Search for memories semantically
   */
  protected async searchMemories(query: string, caseId?: string): Promise<AgentMemory[]> {
    const result = await memoryManager.semanticSearch({
      semantic: query,
      filters: { caseId }
    });
    return result.memories;
  }

  /**
   * Link memories together
   */
  protected async linkMemories(
    sourceId: string,
    targetId: string,
    type: 'supports' | 'contradicts' | 'relates_to' | 'derives_from',
    strength: number = 0.5
  ): Promise<void> {
    await memoryManager.linkMemories(sourceId, targetId, type, strength);
  }

  /**
   * Handle memory events from other agents
   */
  private async handleExternalMemoryEvent(event: any): Promise<void> {
    if (event.type === 'created' && event.memory.metadata.caseId === this.currentCase?.id) {
      const reactions = await this.reactToMemory(event.memory);
      
      // Store any reaction memories
      for (const reaction of reactions) {
        await memoryManager.createMemory(reaction);
        await subscriptionManager.publishMemoryCreated(reaction);
      }
    }
  }

  /**
   * Handle agent-specific events
   */
  private async handleAgentSpecificEvent(event: any): Promise<void> {
    // Handle events directed specifically at this agent
    console.log(`${this.profile.name} received direct event:`, event);
  }

  /**
   * Handle conflict detection events
   */
  private async handleConflictEvent(event: any): Promise<void> {
    if (event.memory.agentId === this.profile.id || 
        event.memory.metadata.linkedMemories.some((id: string) => 
          // Check if this agent has memories linked to the conflict
          true // Simplified for now
        )) {
      const resolutions = await this.resolveConflict(event.memory, event.memory.metadata.linkedMemories[0]);
      
      for (const resolution of resolutions) {
        await memoryManager.createMemory(resolution);
        await subscriptionManager.publishMemoryCreated(resolution);
      }
    }
  }

  /**
   * Calculate initial TTL based on memory type and confidence
   */
  private calculateInitialTTL(type: MemoryType, confidence: number): number {
    const baseTTL = {
      'observation': 2 * 60 * 60 * 1000,    // 2 hours
      'deduction': 6 * 60 * 60 * 1000,      // 6 hours
      'pattern': 24 * 60 * 60 * 1000,       // 24 hours
      'contradiction': 30 * 60 * 1000       // 30 minutes
    }[type];

    // Adjust based on confidence
    return Math.floor(baseTTL * (0.5 + confidence));
  }

  /**
   * Set current case
   */
  setCurrentCase(mystery: Mystery): void {
    this.currentCase = mystery;
  }

  /**
   * Get agent profile
   */
  getProfile(): AgentProfile {
    return this.profile;
  }

  /**
   * Get current case
   */
  getCurrentCase(): Mystery | undefined {
    return this.currentCase;
  }

  /**
   * Clean up subscriptions
   */
  async cleanup(): Promise<void> {
    // Individual agent cleanup if needed
  }
}
