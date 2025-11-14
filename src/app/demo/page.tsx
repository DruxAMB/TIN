'use client';

import { useState, useEffect, useRef } from 'react';
import { Brain, Clock, Zap, AlertTriangle, ArrowLeft, Play, Pause, RotateCcw } from 'lucide-react';
import { SherlockAgent } from '@/lib/agents/sherlock-agent';
import { WatsonAgent } from '@/lib/agents/watson-agent';
import { MoriartyAgent } from '@/lib/agents/moriarty-agent';
import { AgentMemory, MemoryEvent } from '@/types/memory';
import { getRandomMystery, getMysteryById } from '@/data/mysteries';
import { subscriptionManager } from '@/lib/memory/subscription-manager';

export default function DemoPage() {
  const [currentMystery, setCurrentMystery] = useState(getRandomMystery());
  const [agents] = useState(() => ({
    sherlock: new SherlockAgent(),
    watson: new WatsonAgent(),
    moriarty: new MoriartyAgent()
  }));
  
  const [memories, setMemories] = useState<AgentMemory[]>([]);
  const [events, setEvents] = useState<MemoryEvent[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [demoSpeed, setDemoSpeed] = useState(2000); // milliseconds between steps
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const subscriptionIdsRef = useRef<string[]>([]);
  const isSetupRef = useRef(false);
  
  // Set up event subscriptions
  useEffect(() => {
    const handleMemoryEvent = (event: MemoryEvent) => {
      console.log('🎯 UI received event:', {
        type: event.type,
        agentType: event.memory.agentType,
        agentId: event.memory.agentId,
        channel: event.channel,
        description: event.memory.content.description
      });
      
      setEvents(prev => {
        const newEvents = [event, ...prev.slice(0, 49)];
        console.log(`📊 Total events: ${newEvents.length}`);
        return newEvents;
      });
      
      if (event.type === 'created') {
        setMemories(prev => {
          const newMemories = [event.memory, ...prev];
          console.log(`🧠 Total memories: ${newMemories.length}, Agent: ${event.memory.agentType}`);
          return newMemories;
        });
      }
    };

    // Set up subscriptions only once
    const setupSubscriptions = async () => {
      if (isSetupRef.current) {
        console.log('⚠️ Subscriptions already setup, skipping...');
        return;
      }
      
      console.log('🔌 Setting up UI subscriptions...');
      
      // Clean up any existing subscriptions first
      if (subscriptionIdsRef.current.length > 0) {
        console.log('🧹 Cleaning up existing subscriptions before setup...');
        for (const id of subscriptionIdsRef.current) {
          try {
            await subscriptionManager.unsubscribeById(id);
          } catch (error) {
            console.error('Failed to cleanup existing subscription:', id, error);
          }
        }
        subscriptionIdsRef.current = [];
      }
      
      try {
        isSetupRef.current = true;
        
        const globalSub = await subscriptionManager.subscribe('memories:global', handleMemoryEvent);
        const urgentSub = await subscriptionManager.subscribe('memories:urgent', handleMemoryEvent);
        
        // Subscribe to agent-specific channels
        const sherlockSub = await subscriptionManager.subscribe('memories:agent:sherlock_001', handleMemoryEvent);
        const watsonSub = await subscriptionManager.subscribe('memories:agent:watson_001', handleMemoryEvent);
        const moriartySub = await subscriptionManager.subscribe('memories:agent:moriarty_001', handleMemoryEvent);
        
        subscriptionIdsRef.current = [globalSub, urgentSub, sherlockSub, watsonSub, moriartySub];
        console.log('✅ UI subscriptions registered:', subscriptionIdsRef.current.length, 'channels');
      } catch (error) {
        console.error('❌ Failed to set up UI subscriptions:', error);
        isSetupRef.current = false;
      }
    };

    setupSubscriptions();

    return () => {
      if (subscriptionIdsRef.current.length > 0) {
        console.log('🧹 Cleaning up UI subscriptions:', subscriptionIdsRef.current.length);
        subscriptionIdsRef.current.forEach(async (id) => {
          try {
            await subscriptionManager.unsubscribeById(id);
          } catch (error) {
            console.error('Failed to cleanup subscription:', id, error);
          }
        });
        subscriptionIdsRef.current = [];
      }
      isSetupRef.current = false;
    };
  }, []);

  // Set current case for all agents
  useEffect(() => {
    agents.sherlock.setCurrentCase(currentMystery);
    agents.watson.setCurrentCase(currentMystery);
    agents.moriarty.setCurrentCase(currentMystery);
  }, [currentMystery, agents]);

  // Demo automation
  useEffect(() => {
    if (isRunning && currentStep < currentMystery.clues.length) {
      console.log(`🎬 Demo step ${currentStep + 1}/${currentMystery.clues.length}`);
      
      intervalRef.current = setTimeout(async () => {
        const clue = currentMystery.clues[currentStep];
        
        // Each agent analyzes the clue
        try {
          console.log(`🔍 Analyzing clue: "${clue.content}"`);
          const [sherlockMemories, watsonMemories, moriartyMemories] = await Promise.all([
            agents.sherlock.analyzeClue(clue, currentMystery.id),
            agents.watson.analyzeClue(clue, currentMystery.id),
            agents.moriarty.analyzeClue(clue, currentMystery.id)
          ]);
          
          console.log(`✅ Step ${currentStep + 1} completed`);
          
          // Move to next step
          setCurrentStep(prev => prev + 1);
          
        } catch (error) {
          console.error('Demo step error:', error);
          setIsRunning(false);
        }
      }, demoSpeed);
    } else if (currentStep >= currentMystery.clues.length) {
      console.log('🎉 Demo completed!');
      setIsRunning(false);
    }

    return () => {
      if (intervalRef.current) {
        clearTimeout(intervalRef.current);
      }
    };
  }, [isRunning, currentStep, currentMystery.clues.length, demoSpeed]);

  const startDemo = () => {
    if (currentStep >= currentMystery.clues.length) {
      resetDemo();
    }
    setIsRunning(true);
  };

  const pauseDemo = () => {
    setIsRunning(false);
  };

  const resetDemo = () => {
    setIsRunning(false);
    setCurrentStep(0);
    setMemories([]);
    setEvents([]);
  };

  const nextMystery = () => {
    setCurrentMystery(getRandomMystery());
    resetDemo();
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-8">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8 border-b pb-8">
          <button 
            onClick={() => window.location.href = '/'}
            className="flex items-center text-gray-600 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Home
          </button>
          
          <div className="text-center">
            <h1 className="text-4xl font-bold text-black mb-2">TIN Live Demo</h1>
            <p className="text-gray-600">Watch AI agents collaborate in real-time</p>
          </div>
          
          <div className="flex space-x-2">
            <button 
              onClick={nextMystery}
              className="bg-black hover:bg-gray-900 text-white px-4 py-2 rounded-md transition-colors"
            >
              New Mystery
            </button>
          </div>
        </div>

        {/* Current Mystery */}
        <div className="border border-gray-200 rounded-lg p-6 mb-8 bg-white">
          <h2 className="text-2xl font-bold text-black mb-2">{currentMystery.title}</h2>
          <p className="text-gray-600 mb-4">{currentMystery.description}</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">
                Difficulty: <span className="text-black capitalize">{currentMystery.difficulty}</span>
              </span>
              <span className="text-sm text-gray-500">
                Clues: {currentStep}/{currentMystery.clues.length}
              </span>
            </div>
            
            {/* Demo Controls */}
            <div className="flex items-center space-x-4">
              <select 
                value={demoSpeed}
                onChange={(e) => setDemoSpeed(Number(e.target.value))}
                className="border border-gray-300 text-black rounded-md px-3 py-1 text-sm"
              >
                <option value={1000}>Fast (1s)</option>
                <option value={2000}>Normal (2s)</option>
                <option value={3000}>Slow (3s)</option>
              </select>
              
              <button
                onClick={resetDemo}
                className="flex items-center border border-gray-300 hover:bg-gray-50 text-black px-4 py-2 rounded-md transition-colors"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </button>
              
              <button
                onClick={isRunning ? pauseDemo : startDemo}
                className="flex items-center bg-black hover:bg-gray-900 text-white px-4 py-2 rounded-md transition-colors"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4 mr-2" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    {currentStep === 0 ? 'Start' : 'Resume'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Agent Status Cards */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-black mb-4">Active Agents</h3>
            
            <AgentStatusCard 
              name="Sherlock Holmes"
              status={isRunning ? 'analyzing' : 'waiting'}
              memoryCount={memories.filter(m => m.agentType === 'sherlock').length}
              speciality="Pattern Analysis"
            />
            
            <AgentStatusCard 
              name="Dr. Watson"
              status={isRunning ? 'correlating' : 'ready'}
              memoryCount={memories.filter(m => m.agentType === 'watson').length}
              speciality="Medical Analysis"
            />
            
            <AgentStatusCard 
              name="Professor Moriarty"
              status={isRunning ? 'challenging' : 'skeptical'}
              memoryCount={memories.filter(m => m.agentType === 'moriarty').length}
              speciality="Contradiction Detection"
            />
          </div>

          {/* Live Memory Feed */}
          <div className="border border-gray-200 rounded-lg p-6 bg-white">
            <h3 className="text-xl font-bold text-black mb-4 flex items-center">
              <Brain className="w-5 h-5 mr-2" />
              Live Memory Stream
            </h3>
            
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {memories.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No memories yet. Start the demo to see agents think!
                </p>
              ) : (
                memories.slice(0, 10).map((memory, index) => (
                  <MemoryCard key={memory.id} memory={memory} isNew={index < 3} />
                ))
              )}
            </div>
          </div>

          {/* Event Timeline */}
          <div className="border border-gray-200 rounded-lg p-6 bg-white">
            <h3 className="text-xl font-bold text-black mb-4 flex items-center">
              <Zap className="w-5 h-5 mr-2" />
              Real-time Events
            </h3>
            
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {events.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No events yet. Events will appear as agents collaborate.
                </p>
              ) : (
                events.slice(0, 15).map((event, index) => (
                  <EventCard key={index} event={event} />
                ))
              )}
            </div>
          </div>
        </div>

        {/* Current Clue Display */}
        {currentStep < currentMystery.clues.length && (
          <div className="mt-8 border border-gray-200 rounded-lg p-6 bg-white">
            <h3 className="text-xl font-bold text-black mb-4">
              Current Clue #{currentStep + 1}
            </h3>
            <div className="bg-gray-50 rounded-lg p-4 border">
              <p className="text-black text-lg">{currentMystery.clues[currentStep].content}</p>
              <div className="flex items-center mt-2 space-x-4 text-sm">
                <span className="text-gray-500">
                  Type: <span className="text-black capitalize">{currentMystery.clues[currentStep].category}</span>
                </span>
                <span className="text-gray-500">
                  Relevance: <span className="text-black">{Math.round(currentMystery.clues[currentStep].relevance * 100)}%</span>
                </span>
                {currentMystery.clues[currentStep].isRedHerring && (
                  <span className="text-red-600 flex items-center">
                    <AlertTriangle className="w-4 h-4 mr-1" />
                    Red Herring
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AgentStatusCard({ name, status, memoryCount, speciality }: {
  name: string;
  status: string;
  memoryCount: number;
  speciality: string;
}) {
  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white">
      <div className="flex items-center mb-3">
        <div className="w-3 h-3 rounded-full bg-black mr-3" />
        <div>
          <h4 className="text-black font-semibold">{name}</h4>
          <p className="text-gray-600 text-sm">{speciality}</p>
        </div>
      </div>
      
      <div className="flex justify-between items-center text-sm">
        <span className="text-gray-500">Status:</span>
        <span className="text-black capitalize">{status}</span>
      </div>
      
      <div className="flex justify-between items-center text-sm mt-1">
        <span className="text-gray-500">Memories:</span>
        <span className="text-black">{memoryCount}</span>
      </div>
    </div>
  );
}

function MemoryCard({ memory, isNew }: { memory: AgentMemory; isNew: boolean }) {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    const updateTimeLeft = () => {
      const now = Date.now();
      const expires = memory.metadata.created + memory.ttl;
      setTimeLeft(Math.max(0, expires - now));
    };

    updateTimeLeft();
    const interval = setInterval(updateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, [memory]);

  const agentColors = {
    sherlock: 'border-l-black',
    watson: 'border-l-gray-400',
    moriarty: 'border-l-gray-600'
  };

  return (
    <div className={`bg-gray-50 border-l-4 ${agentColors[memory.agentType]} rounded-r-lg p-3 ${isNew ? 'animate-pulse' : ''} border border-gray-200`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs text-gray-600 capitalize">{memory.agentType}</span>
        <span className="text-xs text-gray-600 flex items-center">
          <Clock className="w-3 h-3 mr-1" />
          {Math.round(timeLeft / 1000)}s
        </span>
      </div>
      
      <p className="text-black text-sm mb-2">{memory.content.description}</p>
      
      <div className="flex justify-between items-center text-xs">
        <span className="text-gray-600 capitalize">{memory.content.type}</span>
        <span className="text-gray-600">{Math.round(memory.content.confidence * 100)}% confidence</span>
      </div>
    </div>
  );
}

function EventCard({ event }: { event: MemoryEvent }) {
  const eventColors = {
    created: 'border-green-500',
    updated: 'border-blue-500',
    expired: 'border-gray-400',
    conflict_detected: 'border-red-500',
    linked: 'border-black'
  };

  return (
    <div className={`border-l-4 ${eventColors[event.type]} bg-gray-50 rounded-r p-2 border border-gray-200`}>
      <div className="flex justify-between items-center text-xs">
        <span className="text-black capitalize">{event.type.replace('_', ' ')}</span>
        <span className="text-gray-600">
          {new Date(event.timestamp).toLocaleTimeString()}
        </span>
      </div>
      <p className="text-gray-600 text-xs mt-1">
        {event.memory.content.description}
      </p>
    </div>
  );
}
