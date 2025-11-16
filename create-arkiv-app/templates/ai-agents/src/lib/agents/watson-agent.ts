import { DetectiveAgent } from './base-agent';
import { AgentMemory, AgentProfile, Clue } from '@/types/memory';

export class WatsonAgent extends DetectiveAgent {
  constructor() {
    const profile: AgentProfile = {
      id: 'watson_001',
      type: 'watson',
      name: 'Dr. John Watson',
      description: 'Medical expertise and methodical data correlation',
      specialties: ['medical_analysis', 'data_correlation', 'evidence_documentation'],
      personality: {
        analytical: 0.75,
        collaborative: 0.9,
        skeptical: 0.4
      }
    };
    
    super(profile);
  }

  async analyzeClue(clue: Clue, caseId: string): Promise<AgentMemory[]> {
    const memories: AgentMemory[] = [];
    
    // Watson's methodical documentation
    const documentation = await this.createMemory(
      'observation',
      {
        clue,
        medicalNotes: this.provideMedicalInsight(clue),
        systematicAnalysis: this.performSystematicAnalysis(clue)
      },
      0.85,
      `Medical/systematic analysis of: ${clue.content}`,
      ['medical', 'systematic', clue.category, 'documentation'],
      caseId
    );
    memories.push(documentation);

    // Correlate with existing data
    const existingMemories = await this.getRelevantMemories(caseId);
    const correlations = this.findDataCorrelations(clue, existingMemories);
    
    if (correlations.length > 0) {
      const correlationMemory = await this.createMemory(
        'deduction',
        {
          correlations,
          dataPoints: existingMemories.length,
          reliability: this.calculateReliability(correlations)
        },
        0.8,
        `Found ${correlations.length} data correlations`,
        ['correlation', 'data_analysis', 'cross_reference'],
        caseId
      );
      memories.push(correlationMemory);
    }

    return memories;
  }

  async reactToMemory(memory: AgentMemory): Promise<AgentMemory[]> {
    const reactions: AgentMemory[] = [];

    if (memory.agentType === 'sherlock') {
      // Support Sherlock's deductions with data
      const support = await this.createMemory(
        'observation',
        {
          sherlockDeduction: memory.content.data,
          supportingEvidence: this.findSupportingEvidence(memory),
          medicalCorroboration: this.provideMedicalCorroboration(memory)
        },
        0.8,
        `Supporting data for Sherlock's deduction`,
        ['support', 'sherlock_collaboration', 'evidence'],
        memory.metadata.caseId
      );
      reactions.push(support);
      
    } else if (memory.agentType === 'moriarty') {
      // Fact-check Moriarty's contradictions
      const factCheck = await this.createMemory(
        'observation',
        {
          moriartyChallenge: memory.content.data,
          factualVerification: this.verifyFacts(memory),
          medicalAccuracy: this.checkMedicalAccuracy(memory)
        },
        0.75,
        `Fact-checking Moriarty's contradiction`,
        ['fact_check', 'moriarty_analysis', 'verification'],
        memory.metadata.caseId
      );
      reactions.push(factCheck);
    }

    return reactions;
  }

  async resolveConflict(memory: AgentMemory, conflictingMemoryId: string): Promise<AgentMemory[]> {
    const resolutions: AgentMemory[] = [];
    
    // Watson resolves conflicts through systematic evidence review
    const resolution = await this.createMemory(
      'observation',
      {
        evidenceReview: 'Systematic review of conflicting evidence',
        methodology: 'comparative_analysis',
        findings: 'Evidence suggests truth lies in synthesis of perspectives'
      },
      0.75,
      `Evidence-based conflict resolution`,
      ['conflict_resolution', 'evidence', 'systematic_review'],
      memory.metadata.caseId
    );
    
    resolutions.push(resolution);
    return resolutions;
  }

  private provideMedicalInsight(clue: Clue): string[] {
    const insights = [];
    
    if (clue.content.toLowerCase().includes('blood')) {
      insights.push('Blood evidence requires immediate analysis for type and age');
      insights.push('Consider coagulation patterns and spatter analysis');
    }
    
    if (clue.content.toLowerCase().includes('wound') || clue.content.toLowerCase().includes('injury')) {
      insights.push('Wound patterns indicate weapon type and attack angle');
      insights.push('Time of injury affects healing progression');
    }
    
    if (clue.content.toLowerCase().includes('poison') || clue.content.toLowerCase().includes('drug')) {
      insights.push('Toxicological analysis needed');
      insights.push('Consider absorption rates and metabolic factors');
    }
    
    return insights;
  }

  private performSystematicAnalysis(clue: Clue): any {
    return {
      category: clue.category,
      relevanceScore: clue.relevance,
      isRedHerring: clue.isRedHerring,
      systematicNotes: 'Methodical documentation of all observable elements',
      timeOfAnalysis: Date.now()
    };
  }

  private findDataCorrelations(clue: Clue, existingMemories: AgentMemory[]): string[] {
    const correlations: string[] = [];
    
    // Simple correlation detection
    existingMemories.forEach(memory => {
      if (memory.content.type === 'observation') {
        const similarity = this.calculateSimilarity(clue.content, memory.content.description);
        if (similarity > 0.3) {
          correlations.push(`Correlation with memory ${memory.id}: ${similarity.toFixed(2)} similarity`);
        }
      }
    });
    
    return correlations;
  }

  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(' ');
    const words2 = text2.toLowerCase().split(' ');
    const intersection = words1.filter(word => words2.includes(word));
    return intersection.length / Math.max(words1.length, words2.length);
  }

  private calculateReliability(correlations: string[]): number {
    return Math.min(0.9, correlations.length * 0.1 + 0.5);
  }

  private findSupportingEvidence(memory: AgentMemory): string[] {
    return [
      'Cross-referencing with medical databases',
      'Verifying timeline consistency',
      'Checking physical evidence alignment'
    ];
  }

  private provideMedicalCorroboration(memory: AgentMemory): string {
    return 'Medical evidence supports the deduction with high confidence';
  }

  private verifyFacts(memory: AgentMemory): string[] {
    return [
      'Fact-checking against established evidence',
      'Verifying logical consistency',
      'Cross-referencing with reliable sources'
    ];
  }

  private checkMedicalAccuracy(memory: AgentMemory): string {
    return 'Medical aspects of the challenge have been verified';
  }
}
