import { getArkivClient } from '../arkiv/test-integration';
import { MemoryEvent, SubscriptionChannel, AgentMemory } from '@/types/memory';

type EventCallback = (event: MemoryEvent) => void;

export class SubscriptionManager {
  private subscriptions = new Map<string, EventCallback[]>();
  private arkivSubscriptions = new Map<string, any>(); // Store Arkiv subscription objects
  private subscriptionIds = new Map<string, { channel: string; callback: EventCallback }>(); // Track individual subscriptions
  private static instance: SubscriptionManager | null = null;

  /**
   * Subscribe to memory events on a specific channel
   */
  async subscribe(channel: SubscriptionChannel, callback: EventCallback): Promise<string> {
    try {
      console.log(`📝 Registering callback for channel: ${channel}`);
      
      // Add callback to our local registry
      if (!this.subscriptions.has(channel)) {
        this.subscriptions.set(channel, []);
      }
      
      const callbacks = this.subscriptions.get(channel)!;
      
      // Check if this exact callback is already registered (prevent duplicates)
      if (callbacks.includes(callback)) {
        console.log(`⚠️ Callback already registered for ${channel}, skipping duplicate`);
        // Return existing subscription ID if found
        for (const [id, sub] of this.subscriptionIds.entries()) {
          if (sub.channel === channel && sub.callback === callback) {
            return id;
          }
        }
      }
      
      callbacks.push(callback);
      console.log(`✅ Callback registered. Total callbacks for ${channel}: ${callbacks.length}`);

      // Set up Arkiv subscription if this is the first subscriber for this channel
      if (!this.arkivSubscriptions.has(channel)) {
        const client = await getArkivClient();
        
        // Check if client has subscribe method (real vs mock client)
        if (typeof client.subscribe === 'function') {
          const arkivSub = await client.subscribe(channel, (data: any) => {
            this.handleArkivEvent(channel, data);
          });
          this.arkivSubscriptions.set(channel, arkivSub);
        } else {
          console.warn(`Arkiv client doesn't support subscriptions. Channel: ${channel}`);
          // Set placeholder subscription for tracking
          this.arkivSubscriptions.set(channel, { channel, mock: true });
        }
      }

      // Generate unique subscription ID and track it
      const subscriptionId = `${channel}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      this.subscriptionIds.set(subscriptionId, { channel, callback });
      
      return subscriptionId;
    } catch (error) {
      console.error('Failed to subscribe to channel:', channel, error);
      throw error;
    }
  }

  /**
   * Unsubscribe from a channel
   */
  async unsubscribe(channel: SubscriptionChannel, callback: EventCallback): Promise<void> {
    try {
      const callbacks = this.subscriptions.get(channel);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index > -1) {
          callbacks.splice(index, 1);
        }

        // If no more callbacks, unsubscribe from Arkiv
        if (callbacks.length === 0) {
          const arkivSub = this.arkivSubscriptions.get(channel);
          if (arkivSub) {
            const client = await getArkivClient();
            await client.unsubscribe(arkivSub);
            this.arkivSubscriptions.delete(channel);
          }
          this.subscriptions.delete(channel);
        }
      }
    } catch (error) {
      console.error('Failed to unsubscribe from channel:', channel, error);
    }
  }

  /**
   * Publish a memory event to subscribers
   */
  async publishMemoryEvent(event: MemoryEvent): Promise<void> {
    try {
      // Publish to Arkiv
      const client = await getArkivClient();
      await client.publish(event.channel, event);
      
      // Also trigger local callbacks immediately for better UX
      this.handleArkivEvent(event.channel, event);
    } catch (error) {
      console.error('Failed to publish memory event:', error);
      throw error;
    }
  }

  /**
   * Convenience method to publish memory creation event
   */
  async publishMemoryCreated(memory: AgentMemory): Promise<void> {
    const event: MemoryEvent = {
      type: 'created',
      memory,
      agentId: memory.agentId,
      timestamp: Date.now(),
      channel: 'memories:global'
    };

    await this.publishMemoryEvent(event);

    // Also publish to agent-specific and case-specific channels
    await this.publishMemoryEvent({
      ...event,
      channel: `memories:agent:${memory.agentId}` as SubscriptionChannel
    });

    if (memory.metadata.caseId) {
      await this.publishMemoryEvent({
        ...event,
        channel: `memories:case:${memory.metadata.caseId}` as SubscriptionChannel
      });
    }
  }

  /**
   * Publish memory update event
   */
  async publishMemoryUpdated(memory: AgentMemory): Promise<void> {
    const event: MemoryEvent = {
      type: 'updated',
      memory,
      agentId: memory.agentId,
      timestamp: Date.now(),
      channel: 'memories:global'
    };

    await this.publishMemoryEvent(event);
  }

  /**
   * Publish conflict detection event
   */
  async publishConflictDetected(memory: AgentMemory, conflictingMemoryId: string): Promise<void> {
    const event: MemoryEvent = {
      type: 'conflict_detected',
      memory: {
        ...memory,
        metadata: {
          ...memory.metadata,
          linkedMemories: [...memory.metadata.linkedMemories, conflictingMemoryId]
        }
      },
      agentId: memory.agentId,
      timestamp: Date.now(),
      channel: 'memories:conflicts'
    };

    await this.publishMemoryEvent(event);
    
    // Also publish urgent alert
    await this.publishMemoryEvent({
      ...event,
      channel: 'memories:urgent'
    });
  }

  /**
   * Handle incoming events from Arkiv
   */
  private handleArkivEvent(channel: SubscriptionChannel, data: any): void {
    const callbacks = this.subscriptions.get(channel);
    console.log(`📡 Event received on ${channel}:`, data, `Callbacks: ${callbacks?.length || 0}`);
    
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in subscription callback:', error);
        }
      });
    } else {
      console.warn(`⚠️ No callbacks registered for channel: ${channel}`);
    }
  }

  /**
   * Get all active subscriptions (for debugging)
   */
  getActiveSubscriptions(): string[] {
    return Array.from(this.subscriptions.keys());
  }

  /**
   * Unsubscribe using subscription ID
   */
  async unsubscribeById(subscriptionId: string): Promise<void> {
    const subscription = this.subscriptionIds.get(subscriptionId);
    if (!subscription) {
      console.warn(`Subscription ID not found: ${subscriptionId}`);
      return;
    }

    const { channel, callback } = subscription;
    
    // Remove from local registry
    const callbacks = this.subscriptions.get(channel);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
        console.log(`🗑️ Removed callback for ${channel}. Remaining: ${callbacks.length}`);
        
        // If no more callbacks for this channel, clean up Arkiv subscription
        if (callbacks.length === 0) {
          this.subscriptions.delete(channel);
          
          const arkivSub = this.arkivSubscriptions.get(channel);
          if (arkivSub) {
            try {
              const client = await getArkivClient();
              if (typeof client.unsubscribe === 'function') {
                await client.unsubscribe(arkivSub);
              }
              this.arkivSubscriptions.delete(channel);
              console.log(`🧹 Cleaned up Arkiv subscription for ${channel}`);
            } catch (error) {
              console.error('Failed to cleanup Arkiv subscription:', channel, error);
            }
          }
        }
      }
    }
    
    // Remove from tracking
    this.subscriptionIds.delete(subscriptionId);
  }

  /**
   * Clean up all subscriptions (deprecated - use unsubscribeById instead)
   */
  async cleanup(): Promise<void> {
    console.warn('⚠️ cleanup() called - this clears ALL subscriptions');
    
    for (const [channel, arkivSub] of this.arkivSubscriptions.entries()) {
      try {
        const client = await getArkivClient();
        if (typeof client.unsubscribe === 'function') {
          await client.unsubscribe(arkivSub);
        }
      } catch (error) {
        console.error('Failed to cleanup subscription:', channel, error);
      }
    }
    
    this.subscriptions.clear();
    this.arkivSubscriptions.clear();
    this.subscriptionIds.clear();
  }
  /**
   * Get singleton instance
   */
  static getInstance(): SubscriptionManager {
    if (!SubscriptionManager.instance) {
      SubscriptionManager.instance = new SubscriptionManager();
      console.log('🔧 Created new SubscriptionManager singleton');
    }
    return SubscriptionManager.instance;
  }
}

// Export singleton instance
export const subscriptionManager = SubscriptionManager.getInstance();
