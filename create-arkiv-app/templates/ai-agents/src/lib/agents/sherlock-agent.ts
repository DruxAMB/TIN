import { DetectiveAgent } from './base-agent';
import { AgentMemory, AgentProfile, Clue } from '@/types/memory';

export class SherlockAgent extends DetectiveAgent {
  constructor() {
    const profile: AgentProfile = {
      id: 'sherlock_001',
      type: 'sherlock',
      name: 'Sherlock Holmes',
      description: 'Master of logical deduction and pattern analysis',
      specialties: ['pattern_recognition', 'logical_deduction', 'observation'],
      personality: {
        analytical: 0.95,
        collaborative: 0.6,
        skeptical: 0.8
      }
    };
    
    super(profile);
  }

  async analyzeClue(clue: Clue, caseId: string): Promise<AgentMemory[]> {
    const memories: AgentMemory[] = [];
    
    // Create initial observation
    const observation = await this.createMemory(
      'observation',
      {
        clue,
        initialThoughts: this.generateInitialThoughts(clue)
      },
      0.8,
      `Observed clue: ${clue.content}`,
      ['clue', clue.category, 'initial_analysis'],
      caseId
    );
    memories.push(observation);

    // Look for patterns with existing memories
    const existingMemories = await this.getRelevantMemories(caseId);
    const patterns = this.analyzePatterns(clue, existingMemories);
    
    if (patterns.length > 0) {
      const patternMemory = await this.createMemory(
        'pattern',
        {
          patterns,
          relatedClues: existingMemories.map(m => m.id)
        },
        0.7,
        `Identified ${patterns.length} patterns`,
        ['pattern_analysis', 'deduction'],
        caseId
      );
      memories.push(patternMemory);
      
      // Link pattern memory to observation
      await this.linkMemories(observation.id, patternMemory.id, 'derives_from', 0.8);
    }

    // Generate deductions
    const deductions = this.generateDeductions(clue, existingMemories);
    for (const deduction of deductions) {
      const deductionMemory = await this.createMemory(
        'deduction',
        deduction,
        deduction.confidence,
        deduction.reasoning,
        ['deduction', 'logical_inference'],
        caseId
      );
      memories.push(deductionMemory);
      
      // Link to observation
      await this.linkMemories(observation.id, deductionMemory.id, 'derives_from', 0.9);
    }

    return memories;
  }

  async reactToMemory(memory: AgentMemory): Promise<AgentMemory[]> {
    const reactions: AgentMemory[] = [];

    // Sherlock reacts analytically to other agents' memories
    if (memory.agentType === 'watson') {
      // Watson provides supporting data - analyze it
      const analysis = await this.createMemory(
        'deduction',
        {
          watsonData: memory.content.data,
          sherlockAnalysis: this.analyzeWatsonData(memory)
        },
        0.8,
        `Analysis of Watson's findings: ${memory.content.description}`,
        ['collaboration', 'watson_analysis', 'cross_validation'],
        memory.metadata.caseId
      );
      reactions.push(analysis);
      
      // Link to Watson's memory
      await this.linkMemories(memory.id, analysis.id, 'supports', 0.7);
      
    } else if (memory.agentType === 'moriarty') {
      // Moriarty found a contradiction - investigate further
      const investigation = await this.createMemory(
        'deduction',
        {
          contradictionSource: memory.content.data,
          investigationPlan: this.planContradictionInvestigation(memory)
        },
        0.9,
        `Investigating Moriarty's contradiction: ${memory.content.description}`,
        ['contradiction_analysis', 'moriarty_challenge', 'deep_investigation'],
        memory.metadata.caseId
      );
      reactions.push(investigation);
    }

    return reactions;
  }

  async resolveConflict(memory: AgentMemory, conflictingMemoryId: string): Promise<AgentMemory[]> {
    const resolutions: AgentMemory[] = [];
    
    // Sherlock approaches conflicts through logical analysis
    const resolution = await this.createMemory(
      'deduction',
      {
        conflictAnalysis: 'Applying logical principles to resolve contradiction',
        method: 'elimination_of_impossibilities',
        reasoning: 'When you eliminate the impossible, whatever remains, however improbable, must be the truth'
      },
      0.85,
      `Logical resolution of conflict between memories`,
      ['conflict_resolution', 'logic', 'elimination_method'],
      memory.metadata.caseId
    );
    
    resolutions.push(resolution);
    
    // Link to both conflicting memories
    await this.linkMemories(memory.id, resolution.id, 'relates_to', 0.9);
    await this.linkMemories(conflictingMemoryId, resolution.id, 'relates_to', 0.9);
    
    return resolutions;
  }

  private generateInitialThoughts(clue: Clue): string[] {
    const thoughts = ['Elementary observations to be made:'];
    
    if (clue.category === 'physical') {
      thoughts.push('Physical evidence requires careful analysis');
      thoughts.push('Look for signs of staging or manipulation');
    } else if (clue.category === 'testimonial') {
      thoughts.push('Consider the reliability of the witness');
      thoughts.push('Look for inconsistencies in the account');
    } else if (clue.category === 'circumstantial') {
      thoughts.push('Circumstantial evidence requires connecting dots');
      thoughts.push('Consider alternative explanations');
    }
    
    return thoughts;
  }

  private analyzePatterns(clue: Clue, existingMemories: AgentMemory[]): string[] {
    const patterns: string[] = [];
    
    // Look for recurring elements
    const clueWords = clue.content.toLowerCase().split(' ');
    existingMemories.forEach(memory => {
      if (memory.content.type === 'observation') {
        const memoryText = memory.content.description.toLowerCase();
        const commonWords = clueWords.filter(word => memoryText.includes(word));
        
        if (commonWords.length > 1) {
          patterns.push(`Recurring elements: ${commonWords.join(', ')}`);
        }
      }
    });
    
    return patterns;
  }

  private generateDeductions(clue: Clue, existingMemories: AgentMemory[]): Array<{
    confidence: number;
    reasoning: string;
    conclusion: string;
  }> {
    const deductions = [];
    
    // Simple deduction logic based on clue type
    if (clue.category === 'physical' && clue.content.includes('mud')) {
      deductions.push({
        confidence: 0.7,
        reasoning: 'Mud indicates recent outdoor activity, likely in wet conditions',
        conclusion: 'Subject was outside during or after rain'
      });
    }
    
    if (clue.category === 'testimonial' && existingMemories.length > 0) {
      deductions.push({
        confidence: 0.6,
        reasoning: 'Multiple testimonies allow for cross-referencing',
        conclusion: 'Pattern analysis of testimonies may reveal truth'
      });
    }
    
    return deductions;
  }

  private analyzeWatsonData(memory: AgentMemory): string {
    return `Watson's methodical approach complements deductive reasoning. Key insight: ${memory.content.description}`;
  }

  private planContradictionInvestigation(memory: AgentMemory): string[] {
    return [
      'Re-examine fundamental assumptions',
      'Apply elimination method to impossibilities',
      'Seek additional evidence to resolve contradiction',
      'Consider if contradiction reveals deeper truth'
    ];
  }
}
