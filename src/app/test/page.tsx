'use client';

import { useState } from 'react';
import { SherlockAgent } from '@/lib/agents/sherlock-agent';
import { getRandomMystery } from '@/data/mysteries';

export default function TestPage() {
  const [output, setOutput] = useState<string>('');
  
  const runTest = async () => {
    try {
      setOutput('Testing Arkiv integration...\n');
      
      const mystery = getRandomMystery();
      const sherlock = new SherlockAgent();
      sherlock.setCurrentCase(mystery);
      
      const clue = mystery.clues[0];
      setOutput(prev => prev + `\nAnalyzing clue: ${clue.content}\n`);
      
      const memories = await sherlock.analyzeClue(clue, mystery.id);
      
      setOutput(prev => prev + `\nSherlock generated ${memories.length} memories:\n`);
      memories.forEach((memory, i) => {
        setOutput(prev => prev + `${i + 1}. ${memory.content.description} (${memory.content.confidence * 100}% confidence)\n`);
      });
      
      setOutput(prev => prev + '\n✅ Test completed successfully!');
      
    } catch (error) {
      setOutput(prev => prev + `\n❌ Error: ${error}`);
    }
  };
  
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">TIN - Arkiv Integration Test</h1>
      
      <button 
        onClick={runTest}
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded mb-4"
      >
        Run Test
      </button>
      
      <pre className="bg-gray-100 p-4 rounded text-sm whitespace-pre-wrap">
        {output || 'Click "Run Test" to test the Arkiv integration...'}
      </pre>
    </div>
  );
}
