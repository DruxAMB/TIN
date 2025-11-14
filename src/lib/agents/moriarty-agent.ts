import { DetectiveAgent } from './base-agent';
import { AgentMemory, AgentProfile, Clue } from '@/types/memory';

export class MoriartyAgent extends DetectiveAgent {
  constructor() {
    const profile: AgentProfile = {
      id: 'moriarty_001',
      type: 'moriarty',
      name: 'Professor James Moriarty',
      description: 'Counter-intelligence and contradiction detection specialist',
      specialties: ['contradiction_detection', 'alternative_theories', 'skeptical_analysis'],
      personality: {
        analytical: 0.9,
        collaborative: 0.3,
        skeptical: 0.95
      }
    };
    
    super(profile);
  }

  async analyzeClue(clue: Clue, caseId: string): Promise<AgentMemory[]> {
    const memories: AgentMemory[] = [];
    
    // Moriarty's skeptical analysis
    const skepticalAnalysis = await this.createMemory(
      'observation',
      {
        clue,
        skepticalQuestions: this.generateSkepticalQuestions(clue),
        alternativeTheories: this.proposeAlternativeTheories(clue),
        potentialMisdirection: this.assessMisdirection(clue)
      },
      0.8,
      `Skeptical analysis of: ${clue.content}`,
      ['skeptical', 'alternative', clue.category, 'counter_analysis'],
      caseId
    );
    memories.push(skepticalAnalysis);

    // Look for contradictions with existing memories
    const existingMemories = await this.getRelevantMemories(caseId);
    const contradictions = await this.findContradictions(clue, existingMemories);
    
    for (const contradiction of contradictions) {
      const contradictionMemory = await this.createMemory(
        'contradiction',
        contradiction,
        0.85,
        `Contradiction detected: ${contradiction.description}`,
        ['contradiction', 'conflict', 'challenge'],
        caseId
      );
      memories.push(contradictionMemory);
      
      // Link to the contradicting memory
      await this.linkMemories(contradiction.conflictingMemoryId, contradictionMemory.id, 'contradicts', 0.9);
    }

    return memories;
  }

  async reactToMemory(memory: AgentMemory): Promise<AgentMemory[]> {
    const reactions: AgentMemory[] = [];

    // Moriarty challenges everything
    if (memory.agentType === 'sherlock') {
      const challenge = await this.createMemory(
        'contradiction',
        {
          sherlockDeduction: memory.content.data,
          counterArguments: this.generateCounterArguments(memory),
          alternativeExplanations: this.proposeAlternatives(memory),
          logicalFallacies: this.identifyLogicalFallacies(memory)
        },
        0.7,
        `Challenging Sherlock's deduction: ${memory.content.description}`,
        ['challenge', 'sherlock_opposition', 'critical_analysis'],
        memory.metadata.caseId
      );
      reactions.push(challenge);
      
    } else if (memory.agentType === 'watson') {
      const skepticism = await this.createMemory(
        'contradiction',
        {
          watsonEvidence: memory.content.data,
          evidenceChallenges: this.challengeEvidence(memory),
          biasAnalysis: this.analyzeBias(memory),
          reliabilityQuestions: this.questionReliability(memory)
        },
        0.75,
        `Questioning Watson's evidence: ${memory.content.description}`,
        ['challenge', 'watson_skepticism', 'evidence_critique'],
        memory.metadata.caseId
      );
      reactions.push(skepticism);
    }

    return reactions;
  }

  async resolveConflict(memory: AgentMemory, conflictingMemoryId: string): Promise<AgentMemory[]> {
    const resolutions: AgentMemory[] = [];
    
    // Moriarty resolves conflicts by exposing deeper contradictions
    const deeperAnalysis = await this.createMemory(
      'deduction',
      {
        conflictAnalysis: 'Both perspectives may be flawed - seeking third explanation',
        method: 'systematic_doubt',
        finding: 'Truth often lies beyond initial apparent contradictions'
      },
      0.8,
      `Deeper analysis reveals hidden assumptions`,
      ['conflict_resolution', 'systematic_doubt', 'deeper_truth'],
      memory.metadata.caseId
    );
    
    resolutions.push(deeperAnalysis);
    return resolutions;
  }

  private generateSkepticalQuestions(clue: Clue): string[] {
    const questions: string[] = [
      'What if this clue is intentionally planted?',
      'Who benefits from us believing this evidence?',
      'What assumptions are we making about this clue?'
    ];

    if (clue.category === 'testimonial') {
      questions.push('What motivation does the witness have to lie?');
      questions.push('Could the witness be mistaken or manipulated?');
    } else if (clue.category === 'physical') {
      questions.push('Could this evidence have been staged?');
      questions.push('What alternative explanations exist for this evidence?');
    }

    return questions;
  }

  private proposeAlternativeTheories(clue: Clue): string[] {
    const theories: string[] = [
      'Evidence suggests misdirection by true perpetrator',
      'Multiple parties involved with conflicting interests',
      'Apparent victim may be complicit in deception'
    ];

    if (clue.relevance < 0.5) {
      theories.push('This clue may be deliberately irrelevant - a red herring');
    }

    return theories;
  }

  private assessMisdirection(clue: Clue): { likelihood: number; reasoning: string } {
    let likelihood = 0.3; // Base skepticism
    let reasoning = 'Standard skeptical analysis';

    if (clue.isRedHerring) {
      likelihood = 0.9;
      reasoning = 'High probability of intentional misdirection';
    } else if (clue.relevance > 0.8) {
      likelihood = 0.6;
      reasoning = 'Highly relevant clues are sometimes too convenient';
    }

    return { likelihood, reasoning };
  }

  private async findContradictions(clue: Clue, existingMemories: AgentMemory[]): Promise<Array<{
    description: string;
    conflictingMemoryId: string;
    severity: number;
  }>> {
    const contradictions: Array<{
      description: string;
      conflictingMemoryId: string;
      severity: number;
    }> = [];

    existingMemories.forEach(memory => {
      if (memory.content.type === 'deduction') {
        const conflict = this.detectConflict(clue, memory);
        if (conflict.hasConflict) {
          contradictions.push({
            description: `Clue contradicts previous deduction: ${conflict.reason}`,
            conflictingMemoryId: memory.id,
            severity: conflict.severity
          });
        }
      }
    });

    return contradictions;
  }

  private detectConflict(clue: Clue, memory: AgentMemory): {
    hasConflict: boolean;
    reason: string;
    severity: number;
  } {
    // Simple conflict detection - can be enhanced
    const clueWords = clue.content.toLowerCase().split(' ');
    const memoryText = memory.content.description.toLowerCase();
    
    // Look for contradictory keywords
    const contradictions = ['not', 'never', 'impossible', 'unlikely'];
    const hasContradiction = contradictions.some(word => 
      clueWords.includes(word) || memoryText.includes(word)
    );

    return {
      hasConflict: hasContradiction && Math.random() > 0.7, // Add some randomness
      reason: hasContradiction ? 'Contradictory language detected' : 'No obvious conflict',
      severity: hasContradiction ? 0.8 : 0.2
    };
  }

  private generateCounterArguments(memory: AgentMemory): string[] {
    return [
      'The deduction assumes facts not in evidence',
      'Alternative explanations are equally plausible',
      'The reasoning contains unverified assumptions',
      'Correlation does not imply causation'
    ];
  }

  private proposeAlternatives(memory: AgentMemory): string[] {
    return [
      'Consider opposite causation direction',
      'Multiple actors with different motivations',
      'Intentional staging to mislead investigation'
    ];
  }

  private identifyLogicalFallacies(memory: AgentMemory): string[] {
    return [
      'Potential confirmation bias in evidence selection',
      'Hasty generalization from limited data',
      'Post hoc ergo propter hoc fallacy'
    ];
  }

  private challengeEvidence(memory: AgentMemory): string[] {
    return [
      'Chain of custody questions',
      'Potential contamination or tampering',
      'Observer bias in evidence collection'
    ];
  }

  private analyzeBias(memory: AgentMemory): string {
    return 'Evidence interpretation may be influenced by preconceived notions';
  }

  private questionReliability(memory: AgentMemory): string[] {
    return [
      'What is the error rate of this type of evidence?',
      'How reliable is the collection method?',
      'Are there known issues with this analysis technique?'
    ];
  }
}
