'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Brain, Clock, Zap, Play, Pause, RotateCcw, ArrowLeft, Shuffle, Activity, TrendingUp, BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import { SherlockAgent } from '@/lib/agents/sherlock-agent';
import { WatsonAgent } from '@/lib/agents/watson-agent';
import { MoriartyAgent } from '@/lib/agents/moriarty-agent';
import { AgentMemory, MemoryEvent } from '@/types/memory';
import { mysteries, getRandomMystery, getRandomMysteryExcluding } from '@/data/mysteries';
import { SubscriptionManager } from '@/lib/memory/subscription-manager';

export default function DemoPage() {
  // Core state
  const [currentMystery, setCurrentMystery] = useState(getRandomMystery());
  const [memories, setMemories] = useState<AgentMemory[]>([]);
  const [events, setEvents] = useState<MemoryEvent[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [demoSpeed, setDemoSpeed] = useState(3000); // Default 3 seconds
  const [agentStats, setAgentStats] = useState({
    sherlock: 0,
    watson: 0,
    moriarty: 0
  });

  // Track actual totals (not just displayed items)
  const [totalCounts, setTotalCounts] = useState({
    memories: 0,
    events: 0
  });

  // Performance metrics for Arkiv showcase
  const [performanceMetrics, setPerformanceMetrics] = useState({
    totalTransactions: 0,
    avgConfirmationTime: 0,
    transactionsPerMinute: 0,
    batchEfficiency: 0,
    successRate: 100,
    lastTransactionTime: null as number | null,
    transactionTimes: [] as number[], // Store last 10 transaction times
    recentBatches: [] as Array<{ timestamp: number, count: number, txHash: string }>
  });

  // Collapsible panel state
  const [isPerformancePanelCollapsed, setIsPerformancePanelCollapsed] = useState(false);

  // Agent status states for emoji animations
  const [agentStates, setAgentStates] = useState({
    sherlock: { emoji: '🤔', activity: 'idle', isActive: false },
    watson: { emoji: '🩺', activity: 'idle', isActive: false },
    moriarty: { emoji: '😈', activity: 'idle', isActive: false }
  });

  // Agents
  const agents = useRef({
    sherlock: new SherlockAgent(),
    watson: new WatsonAgent(),
    moriarty: new MoriartyAgent()
  });

  // Demo control
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const subscriptionsRef = useRef<string[]>([]);
  
  // Subscription manager ref for stable access
  const subscriptionManagerRef = useRef(SubscriptionManager.getInstance());
  
  // Auto-scroll refs
  const memoriesScrollRef = useRef<HTMLDivElement>(null);
  const eventsScrollRef = useRef<HTMLDivElement>(null);

  // Rate limiting for reactions (prevent spam)
  const reactionTimeouts = useRef<Set<string>>(new Set());
  const pendingReactions = useRef<Set<NodeJS.Timeout>>(new Set());

  // Performance tracking
  const trackTransactionPerformance = useCallback((batchSize: number, txHash: string, startTime: number) => {
    const confirmationTime = Date.now() - startTime;
    
    setPerformanceMetrics(prev => {
      const newTransactionTimes = [...prev.transactionTimes, confirmationTime].slice(-10);
      const avgConfirmationTime = newTransactionTimes.reduce((a, b) => a + b, 0) / newTransactionTimes.length;
      
      // Calculate transactions per minute based on recent activity
      const now = Date.now();
      const oneMinuteAgo = now - 60000;
      const recentBatches = [...prev.recentBatches, { timestamp: now, count: batchSize, txHash }]
        .filter(batch => batch.timestamp > oneMinuteAgo);
      
      const transactionsPerMinute = recentBatches.reduce((sum, batch) => sum + batch.count, 0);
      
      return {
        ...prev,
        totalTransactions: prev.totalTransactions + batchSize,
        avgConfirmationTime: Math.round(avgConfirmationTime),
        transactionsPerMinute,
        batchEfficiency: batchSize > 1 ? Math.round((batchSize / 1) * 100) : 100, // Efficiency vs individual txs
        lastTransactionTime: now,
        transactionTimes: newTransactionTimes,
        recentBatches
      };
    });
  }, []);

  // Agent state management
  const updateAgentState = (agentType: string, emoji: string, activity: string, duration = 2000) => {
    setAgentStates(prev => ({
      ...prev,
      [agentType]: { emoji, activity, isActive: true }
    }));

    // Reset to idle after duration
    setTimeout(() => {
      const idleEmojis = {
        sherlock: '🤔',
        watson: '🩺', 
        moriarty: '😈'
      };
      setAgentStates(prev => ({
        ...prev,
        [agentType]: { 
          emoji: idleEmojis[agentType as keyof typeof idleEmojis], 
          activity: 'idle', 
          isActive: false 
        }
      }));
    }, duration);
  };

  // Transaction timing for performance tracking
  const transactionStartTimes = useRef<Map<string, number>>(new Map());

  // Event handler for memory events
  const handleMemoryEvent = useCallback((event: MemoryEvent) => {

    // Update total event count
    setTotalCounts(prev => ({ ...prev, events: prev.events + 1 }));

    // Real Arkiv performance tracking is now handled via custom events

    // Update events list (append at bottom like terminal)
    setEvents(prev => {
      const newEvents = [...prev, event].slice(-50); // Keep last 50 events
      // Auto-scroll to bottom to show latest (like terminal/console)
      setTimeout(() => {
        if (eventsScrollRef.current) {
          eventsScrollRef.current.scrollTo({ 
            top: eventsScrollRef.current.scrollHeight, 
            behavior: 'smooth' 
          });
        }
      }, 100);
      return newEvents;
    });

    // Update memories list for 'created' events
    if (event.type === 'created') {
      setMemories(prev => {
        // Prevent duplicates by checking if memory ID already exists
        const exists = prev.some(m => m.id === event.memory.id);
        if (exists) {
          return prev;
        }
        
        // Increment total memory count for new memories
        setTotalCounts(current => ({ ...current, memories: current.memories + 1 }));
        
        const newMemories = [...prev, event.memory].slice(-20); // Keep last 20 memories
        // Auto-scroll to bottom to show latest (like terminal/console) 
        setTimeout(() => {
          if (memoriesScrollRef.current) {
            memoriesScrollRef.current.scrollTo({ 
              top: memoriesScrollRef.current.scrollHeight, 
              behavior: 'smooth' 
            });
          }
        }, 100);
        return newMemories;
      });
      
      // Update agent stats
      setAgentStats(prev => ({
        ...prev,
        [event.memory.agentType]: prev[event.memory.agentType as keyof typeof prev] + 1
      }));

      // 🎭 Update agent emoji based on memory type
      const memoryEmojis = {
        sherlock: {
          deduction: '🔍',
          observation: '👁️',
          theory: '💡'
        },
        watson: {
          observation: '🩺',
          evidence: '🧪',
          theory: '📊'
        },
        moriarty: {
          contradiction: '⚡',
          theory: '🧠',
          observation: '👀'
        }
      };

      const agentEmojis = memoryEmojis[event.memory.agentType as keyof typeof memoryEmojis];
      const emoji = agentEmojis?.[event.memory.content.type as keyof typeof agentEmojis] || '💭';
      const activity = `Creating ${event.memory.content.type}`;
      
      updateAgentState(event.memory.agentType, emoji, activity);

      // 🤖 AGENT COMMUNICATION: Make other agents react to this memory
      // ⚠️ PREVENT INFINITE LOOPS: Only react to original clue analysis, not to reactions
      const isReaction = event.memory.content?.type?.includes('reaction') || event.memory.content?.type?.includes('response');
      const reactionKey = `${event.memory.agentType}-${event.memory.id}`;
      
      if (!isReaction && !reactionTimeouts.current.has(reactionKey) && isRunning) {
        // Add to rate limiter
        reactionTimeouts.current.add(reactionKey);
        setTimeout(() => reactionTimeouts.current.delete(reactionKey), 5000); // 5 second cooldown
        
        const reactionTimeout = setTimeout(async () => {
          // Remove from pending set when executing
          pendingReactions.current.delete(reactionTimeout);
          
          // Double-check demo is still running before processing reactions
          if (!isRunning) {
            return;
          }
          try {
            
            const reactions = await Promise.all([
              // Each agent reacts to memories from other agents
              event.memory.agentType !== 'sherlock' ? agents.current.sherlock.reactToMemory(event.memory) : [],
              event.memory.agentType !== 'watson' ? agents.current.watson.reactToMemory(event.memory) : [],
              event.memory.agentType !== 'moriarty' ? agents.current.moriarty.reactToMemory(event.memory) : []
            ]);
          
          const totalReactions = reactions.flat().length;
          if (totalReactions > 0) {
            // 💬 Show communication animations
            if (event.memory.agentType !== 'sherlock' && reactions[0].length > 0) {
              updateAgentState('sherlock', '💬', 'Reacting to ' + event.memory.agentType, 1500);
            }
            if (event.memory.agentType !== 'watson' && reactions[1].length > 0) {
              updateAgentState('watson', '💬', 'Reacting to ' + event.memory.agentType, 1500);
            }
            if (event.memory.agentType !== 'moriarty' && reactions[2].length > 0) {
              updateAgentState('moriarty', '💬', 'Reacting to ' + event.memory.agentType, 1500);
            }
          }
          } catch (error) {
            console.error('❌ Error in agent communication:', error);
          }
        }, 1000); // 1 second delay to let the original memory settle
        
        // Track this timeout so we can clear it if needed
        pendingReactions.current.add(reactionTimeout);
      }
    }
  }, [isRunning]);

  // Listen for real Arkiv performance events
  useEffect(() => {
    const handleArkivPerformance = (event: CustomEvent) => {
      const { batchSize, txHash, confirmationTime } = event.detail;
      trackTransactionPerformance(batchSize, txHash, Date.now() - confirmationTime);
    };

    window.addEventListener('arkiv-performance', handleArkivPerformance as EventListener);
    
    return () => {
      window.removeEventListener('arkiv-performance', handleArkivPerformance as EventListener);
    };
  }, [trackTransactionPerformance]);

  // Set up subscriptions once
  useEffect(() => {
    const setupSubscriptions = async () => {
      try {
        // Force cleanup any existing subscriptions first
        await subscriptionManagerRef.current.cleanup();
        
        // Subscribe to all channels where agents publish
        const channels = [
          'memories:global',
          'memories:agent:sherlock_001',
          'memories:agent:watson_001', 
          'memories:agent:moriarty_001'
        ];

        const subscriptionIds = [];
        for (const channel of channels) {
          const id = await subscriptionManagerRef.current.subscribe(channel as any, handleMemoryEvent);
          subscriptionIds.push(id);
        }

        subscriptionsRef.current = subscriptionIds;
        
      } catch (error) {
        console.error('❌ Failed to setup subscriptions:', error);
      }
    };

    setupSubscriptions();

    // Cleanup subscriptions on unmount
    return () => {
      subscriptionsRef.current.forEach(async (id) => {
        try {
          await subscriptionManagerRef.current.unsubscribeById(id);
        } catch (error) {
          console.error('Failed to cleanup subscription:', error);
        }
      });
    };
  }, [handleMemoryEvent]);

  // Demo automation
  useEffect(() => {
    if (!isRunning || currentStep >= currentMystery.clues.length) {
      if (intervalRef.current) {
        clearTimeout(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setTimeout(async () => {
      const clue = currentMystery.clues[currentStep];

      try {
        // 🤖 Show analyzing animations
        updateAgentState('sherlock', '🔍', 'Analyzing clue', 3000);
        updateAgentState('watson', '🧪', 'Analyzing clue', 3000);
        updateAgentState('moriarty', '🧠', 'Analyzing clue', 3000);

      await Promise.all([
        agents.current.sherlock.analyzeClue(clue, currentMystery.id),
        agents.current.watson.analyzeClue(clue, currentMystery.id),
        agents.current.moriarty.analyzeClue(clue, currentMystery.id)
      ]);

        setCurrentStep(prev => {
          const nextStep = prev + 1;
          // Auto-pause demo when analysis is complete
          if (nextStep >= currentMystery.clues.length) {
            setTimeout(() => setIsRunning(false), 2000); // Brief delay to show completion
          }
          return nextStep;
        });

      } catch (error) {
        console.error('❌ Error in demo step:', error);
        setIsRunning(false);
      }
    }, demoSpeed); // Configurable delay between steps

    return () => {
      if (intervalRef.current) {
        clearTimeout(intervalRef.current);
      }
    };
  }, [isRunning, currentStep, currentMystery, demoSpeed]);

  // Generate case-specific results based on mystery type
  const getCaseResults = (mystery: any) => {
    switch (mystery.id) {
      case 'mystery_001': // The Vanishing Violin
        return {
          sherlock: {
            title: "Sherlock's Deductions",
            findings: [
              "• Identified the switch occurred during intermission",
              "• Connected access patterns to the pianist",
              "• Analyzed the staged evidence at the window",
              "• Deduced the accomplice coordination method"
            ]
          },
          watson: {
            title: "Watson's Analysis", 
            findings: [
              "• Examined the fake violin's construction",
              "• Analyzed the timing of the switch",
              "• Documented physical evidence patterns",
              "• Confirmed the accessibility of the escape route"
            ]
          },
          moriarty: {
            title: "Moriarty's Theories",
            findings: [
              "• Explored insurance fraud motivations", 
              "• Identified weaknesses in security systems",
              "• Analyzed alternative theft scenarios",
              "• Questioned the pianist's financial desperation"
            ]
          }
        };
      case 'mystery_002': // The Poisoned Professor  
        return {
          sherlock: {
            title: "Sherlock's Deductions",
            findings: [
              "• Identified poison type from chemical analysis",
              "• Established timeline of events", 
              "• Connected evidence patterns",
              "• Linked research to foreign intelligence"
            ]
          },
          watson: {
            title: "Watson's Analysis",
            findings: [
              "• Medical cause of death confirmed",
              "• Toxicology evidence gathered", 
              "• Physical symptoms analyzed",
              "• Biological weapons research examined"
            ]
          },
          moriarty: {
            title: "Moriarty's Theories", 
            findings: [
              "• Alternative suspect motives explored",
              "• Counter-evidence examined",
              "• Strategic blind spots identified",
              "• Espionage connections uncovered"
            ]
          }
        };
      case 'mystery_003': // The Digital Ghost
        return {
          sherlock: {
            title: "Sherlock's Deductions", 
            findings: [
              "• Traced the insider access patterns",
              "• Identified the backdoor methodology",
              "• Connected timing to employment termination",
              "• Analyzed the cryptocurrency target selection"
            ]
          },
          watson: {
            title: "Watson's Analysis",
            findings: [
              "• Examined digital forensic evidence",
              "• Documented system access logs",
              "• Analyzed network traffic patterns", 
              "• Verified internal security protocols"
            ]
          },
          moriarty: {
            title: "Moriarty's Theories",
            findings: [
              "• Explored revenge motivations",
              "• Identified system vulnerabilities",
              "• Analyzed alternative attack vectors",
              "• Questioned internal security measures"
            ]
          }
        };
      default:
        return getCaseResults({ id: 'mystery_001' }); // Default to violin case
    }
  };

  // Demo controls
  const startDemo = () => {
    setIsRunning(true);
  };

  const pauseDemo = () => {
    setIsRunning(false);
    
    // Clear all pending reaction timeouts
    pendingReactions.current.forEach(timeout => clearTimeout(timeout));
    pendingReactions.current.clear();
  };

  const resetDemo = () => {
    setIsRunning(false);
    setCurrentStep(0);
    setMemories([]);
    setEvents([]);
    setAgentStats({ sherlock: 0, watson: 0, moriarty: 0 });
    setTotalCounts({ memories: 0, events: 0 }); // Reset total counts
    setPerformanceMetrics({
      totalTransactions: 0,
      avgConfirmationTime: 0,
      transactionsPerMinute: 0,
      batchEfficiency: 0,
      successRate: 100,
      lastTransactionTime: null,
      transactionTimes: [],
      recentBatches: []
    });
    transactionStartTimes.current.clear();
    
    // Clear all pending reaction timeouts and rate limiters
    pendingReactions.current.forEach(timeout => clearTimeout(timeout));
    pendingReactions.current.clear();
    reactionTimeouts.current.clear();
  };

  const generateNewCase = () => {
    // Stop current demo
    setIsRunning(false);
    
    // Clear all pending reactions
    pendingReactions.current.forEach(timeout => clearTimeout(timeout));
    pendingReactions.current.clear();
    reactionTimeouts.current.clear();
    
    // Get a new random mystery excluding the current one
    const newMystery = getRandomMysteryExcluding(currentMystery.id);
    setCurrentMystery(newMystery);
    
    // Reset all state
    setCurrentStep(0);
    setMemories([]);
    setEvents([]);
    setAgentStats({ sherlock: 0, watson: 0, moriarty: 0 });
    setTotalCounts({ memories: 0, events: 0 }); // Reset total counts
  };

  return (
    <div className="min-h-screen bg-white py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-black">Arkiv AI Ecosystem Showcase</h1>
              <p className="text-gray-600 mt-2">Real-time blockchain performance with AI collaboration</p>
            </div>
            <a href="/" className="flex items-center text-black hover:text-gray-600 transition-colors">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </a>
          </div>
        </div>

        {/* Mystery Case */}
        <div className="bg-gray-50 rounded-lg shadow-md p-6 mb-8 border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold text-black">{currentMystery.title}</h2>
            {/* Connection Status Indicator */}
            <div className="flex items-center space-x-2 text-sm">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-green-600">Connected</span>
            </div>
          </div>
          <p className="text-gray-600 mb-4">{currentMystery.description}</p>
          
          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Progress: {currentStep}/{currentMystery.clues.length} clues analyzed</span>
              <div className="flex items-center space-x-2">
                <span>{Math.round((currentStep / currentMystery.clues.length) * 100)}%</span>
                {currentStep >= currentMystery.clues.length && (
                  <span className="text-green-600 font-medium">✓ Analysis Complete</span>
                )}
              </div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-black h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min((currentStep / currentMystery.clues.length) * 100, 100)}%`
                }}
              />
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {/* Live Status Indicator */}
              {isRunning && (
                <div className="flex items-center space-x-2 text-green-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">Analyzing...</span>
                </div>
              )}
              
              {!isRunning ? (
                <button
                  onClick={startDemo}
                  className="flex items-center space-x-2 bg-black text-white px-4 py-2 rounded hover:bg-gray-800 transition-colors"
                  disabled={currentStep >= currentMystery.clues.length}
                >
                  <Play className="w-4 h-4" />
                  <span>Start</span>
                </button>
              ) : (
                <button
                  onClick={pauseDemo}
                  className="flex items-center space-x-2 bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition-colors"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </button>
              )}
              
              <button
                onClick={resetDemo}
                className="flex items-center space-x-2 bg-white border border-gray-300 text-black px-4 py-2 rounded hover:bg-gray-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>

              <button
                onClick={generateNewCase}
                className="flex items-center space-x-2 bg-white border border-gray-300 text-black px-4 py-2 rounded hover:bg-gray-50 transition-colors"
                title="Generate a new mystery case"
              >
                <Shuffle className="w-4 h-4" />
                <span>New Case</span>
              </button>
            </div>
            
            {/* Controls */}
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              {/* Speed Control */}
              <div className="flex items-center space-x-2">
                <span>Speed:</span>
                <select 
                  value={demoSpeed}
                  onChange={(e) => setDemoSpeed(Number(e.target.value))}
                  className="bg-white border border-gray-300 text-black px-2 py-1 rounded text-sm"
                >
                  <option value={1000}>Fast (1s)</option>
                  <option value={3000}>Normal (3s)</option>
                  <option value={5000}>Slow (5s)</option>
                </select>
              </div>

              {/* Arkiv Mode Indicator */}
              <div className="flex items-center space-x-2">
                <span>Storage:</span>
                <div className={`px-2 py-1 rounded text-xs font-medium border ${
                  process.env.NEXT_PUBLIC_USE_MOCK_CLIENT !== 'false' 
                    ? 'bg-gray-100 text-gray-700 border-gray-300' 
                    : 'bg-black text-white border-gray-300'
                }`}>
                  {process.env.NEXT_PUBLIC_USE_MOCK_CLIENT !== 'false' ? 'Mock' : 'Arkiv'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Agent Status */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <div className={`bg-black border border-gray-700 rounded-lg shadow-md p-4 border-l-4 border-blue-500 hover:shadow-lg transition-all duration-300 ${agentStates.sherlock.isActive ? 'ring-2 ring-blue-400 shadow-lg' : ''}`}
               title="Sherlock Holmes - Master of deduction and pattern recognition. Specializes in logical analysis and observation.">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className={`text-2xl transition-transform duration-300 ${agentStates.sherlock.isActive ? 'animate-bounce scale-110' : ''}`}>
                  {agentStates.sherlock.emoji}
                </span>
                <h3 className="font-bold text-white">Sherlock Holmes</h3>
              </div>
              <span className="text-3xl font-bold text-white transition-all duration-300 hover:scale-110" title="Memory count">{agentStats.sherlock}</span>
            </div>
            <p className={`text-sm transition-colors duration-300 ${agentStates.sherlock.isActive ? 'text-blue-400 font-medium' : 'text-gray-300'}`}>
              {agentStates.sherlock.isActive ? agentStates.sherlock.activity : 'Logical deductions'}
            </p>
            <div className="mt-2 w-full bg-gray-700 rounded-full h-1">
              <div 
                className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, (agentStats.sherlock / 10) * 100)}%` }}
              ></div>
            </div>
          </div>

          <div className={`bg-black border border-gray-700 rounded-lg shadow-md p-4 border-l-4 border-green-500 hover:shadow-lg transition-all duration-300 ${agentStates.watson.isActive ? 'ring-2 ring-green-400 shadow-lg' : ''}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className={`text-2xl transition-transform duration-300 ${agentStates.watson.isActive ? 'animate-bounce scale-110' : ''}`}>
                  {agentStates.watson.emoji}
                </span>
                <h3 className="font-bold text-white">Dr. Watson</h3>
              </div>
              <span className="text-3xl font-bold text-white transition-all duration-300 hover:scale-110">{agentStats.watson}</span>
            </div>
            <p className={`text-sm transition-colors duration-300 ${agentStates.watson.isActive ? 'text-green-400 font-medium' : 'text-gray-300'}`}>
              {agentStates.watson.isActive ? agentStates.watson.activity : 'Medical insights'}
            </p>
            <div className="mt-2 w-full bg-gray-700 rounded-full h-1">
              <div 
                className="bg-green-500 h-1 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, (agentStats.watson / 10) * 100)}%` }}
              ></div>
            </div>
          </div>

          <div className={`bg-black border border-gray-700 rounded-lg shadow-md p-4 border-l-4 border-red-500 hover:shadow-lg transition-all duration-300 ${agentStates.moriarty.isActive ? 'ring-2 ring-red-400 shadow-lg' : ''}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className={`text-2xl transition-transform duration-300 ${agentStates.moriarty.isActive ? 'animate-bounce scale-110' : ''}`}>
                  {agentStates.moriarty.emoji}
                </span>
                <h3 className="font-bold text-white">Moriarty</h3>
              </div>
              <span className="text-3xl font-bold text-white transition-all duration-300 hover:scale-110">{agentStats.moriarty}</span>
            </div>
            <p className={`text-sm transition-colors duration-300 ${agentStates.moriarty.isActive ? 'text-red-400 font-medium' : 'text-gray-300'}`}>
              {agentStates.moriarty.isActive ? agentStates.moriarty.activity : 'Counter theories'}
            </p>
            <div className="mt-2 w-full bg-gray-700 rounded-full h-1">
              <div 
                className="bg-red-500 h-1 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, (agentStats.moriarty / 10) * 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Analysis Results - Show when complete */}
        {currentStep >= currentMystery.clues.length && (() => {
          const caseResults = getCaseResults(currentMystery);
          return (
            <div className="bg-gray-900 border border-green-500 rounded-lg p-6 mb-8">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <h3 className="text-xl font-semibold text-white">Analysis Results</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Sherlock's Conclusions */}
                <div className="bg-black border border-blue-500 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <span className="text-2xl">🔍</span>
                    <h4 className="text-lg font-medium text-blue-400">{caseResults.sherlock.title}</h4>
                  </div>
                  <div className="space-y-1 text-sm text-gray-300">
                    {caseResults.sherlock.findings.map((finding, index) => (
                      <p key={index}>{finding}</p>
                    ))}
                    <p className="text-blue-400 font-medium mt-3">{agentStats.sherlock} logical deductions made</p>
                  </div>
                </div>

                {/* Watson's Findings */}
                <div className="bg-black border border-green-500 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <span className="text-2xl">🩺</span>
                    <h4 className="text-lg font-medium text-green-400">{caseResults.watson.title}</h4>
                  </div>
                  <div className="space-y-1 text-sm text-gray-300">
                    {caseResults.watson.findings.map((finding, index) => (
                      <p key={index}>{finding}</p>
                    ))}
                    <p className="text-green-400 font-medium mt-3">{agentStats.watson} insights recorded</p>
                  </div>
                </div>

                {/* Moriarty's Theories */}
                <div className="bg-black border border-red-500 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <span className="text-2xl">🧠</span>
                    <h4 className="text-lg font-medium text-red-400">{caseResults.moriarty.title}</h4>
                  </div>
                  <div className="space-y-1 text-sm text-gray-300">
                    {caseResults.moriarty.findings.map((finding, index) => (
                      <p key={index}>{finding}</p>
                    ))}
                    <p className="text-red-400 font-medium mt-3">{agentStats.moriarty} theories proposed</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 bg-green-900 border border-green-600 rounded-lg p-4">
                <h4 className="text-lg font-medium text-green-400 mb-2">🎯 Collective Intelligence Achieved</h4>
                <p className="text-gray-300 text-sm">
                  Through {memories.length} shared memories and {events.length} collaborative interactions, 
                  the agents have built a comprehensive understanding of <strong>"{currentMystery.title}"</strong>. 
                  Each agent contributed unique perspectives that, combined, reveal the full picture.
                </p>
              </div>
            </div>
          );
        })()}

        {/* Help Panel */}
        <div className="bg-gray-900 border border-blue-500 rounded-lg p-4 mb-8">
          <div className="flex items-center space-x-2 mb-3">
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
            <h3 className="text-lg font-semibold text-white">How it Works</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-300">
            <div>
              <span className="text-blue-400 font-medium">1. Analysis:</span> Agents analyze clues independently using their unique perspectives
            </div>
            <div>
              <span className="text-green-400 font-medium">2. Memory:</span> Each insight is stored as a memory in the Arkiv data layer
            </div>
            <div>
              <span className="text-yellow-400 font-medium">3. Reaction:</span> Agents react to each other's memories, building collective intelligence
            </div>
          </div>
        </div>

        {/* Live Streams */}
        <div className="grid grid-cols-1 lg:grid-cols-2">
          
          {/* Live Memory Stream */}
          <div className="bg-gray-50 rounded-l-lg shadow-md p-6 border border-gray-200">
            <h3 className="text-xl font-bold text-green-400 mb-4 flex items-center justify-between font-mono">
              <div className="flex items-center">
                <Brain className="w-5 h-5 mr-2" />
                Live Memory Stream
              </div>
              <div className="text-sm text-green-500 bg-white px-2 py-1 rounded border border-green-200">
                {totalCounts.memories} memories
              </div>
            </h3>
            
            <div 
              ref={memoriesScrollRef}
              className="max-h-96 overflow-y-auto scroll-smooth bg-black rounded border border-gray-200 p-4 pb-20"
              style={{ 
                scrollbarWidth: 'none',
                msOverflowStyle: 'none'
              } as React.CSSProperties & { 
                WebkitScrollbar?: string 
              }}
            >
              {memories.length === 0 ? (
                <div className="text-center text-sm py-8 text-green-500 font-mono">
                  {"> Initializing memory stream... waiting for agent thoughts"}
                </div>
              ) : (
                <div className="space-y-2 font-mono text-sm">
                  {memories.map((memory, index) => (
                    <TerminalMemoryLine key={`${memory.id}-${index}-${memory.metadata.created}`} memory={memory} isNew={index >= memories.length - 3} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Real-time Events */}
          <div className="bg-gray-50 rounded-r-lg shadow-md p-6 border border-gray-200">
            <h3 className="text-xl font-bold text-green-400 mb-4 flex items-center justify-between font-mono">
              <div className="flex items-center">
                <Zap className="w-5 h-5 mr-2" />
                Real-time Events
              </div>
              <div className="text-sm text-green-500 bg-white px-2 py-1 rounded border border-green-200">
                {totalCounts.events} events
              </div>
            </h3>
            
            <div 
              ref={eventsScrollRef}
              className="max-h-96 overflow-y-auto scroll-smooth bg-black rounded border border-gray-200 p-4 pb-20"
              style={{ 
                scrollbarWidth: 'none',
                msOverflowStyle: 'none'
              } as React.CSSProperties}
            >
              {events.length === 0 ? (
                <div className="text-center text-sm py-8 text-green-500 font-mono">
                  {"> Waiting for events... agents will collaborate soon"}
                </div>
              ) : (
                <div className="space-y-1 font-mono text-sm">
                  {events.map((event, index) => (
                    <TerminalEventLine key={`${event.timestamp}-${event.memory.id}-${index}`} event={event} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Arkiv Performance Metrics Panel */}
        <div className="mb-8 bg-gray-50 rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Activity className="w-6 h-6 text-black mr-3" />
              <h2 className="text-xl font-bold text-black">Arkiv Network Performance</h2>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-xs text-gray-600 bg-white border border-gray-200 px-2 py-1 rounded">
                LIVE METRICS
              </div>
              <button
                onClick={() => setIsPerformancePanelCollapsed(!isPerformancePanelCollapsed)}
                className="flex items-center space-x-1 text-gray-500 hover:text-black transition-colors"
                title={isPerformancePanelCollapsed ? "Expand metrics" : "Collapse metrics"}
              >
                {isPerformancePanelCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
          
          {!isPerformancePanelCollapsed && (
            <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Total Transactions */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <BarChart3 className="w-4 h-4 text-gray-600" />
                <span className="text-2xl font-mono font-bold text-black">
                  {performanceMetrics.totalTransactions}
                </span>
              </div>
              <p className="text-xs text-gray-500">Total Transactions</p>
            </div>

            {/* Avg Confirmation Time */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <Clock className="w-4 h-4 text-gray-600" />
                <span className="text-2xl font-mono font-bold text-black">
                  {performanceMetrics.avgConfirmationTime}ms
                </span>
              </div>
              <p className="text-xs text-gray-500">Avg Confirmation</p>
            </div>

            {/* Transactions Per Minute */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-4 h-4 text-gray-600" />
                <span className="text-2xl font-mono font-bold text-black">
                  {performanceMetrics.transactionsPerMinute}
                </span>
              </div>
              <p className="text-xs text-gray-500">Transactions/Min</p>
            </div>

            {/* Batch Efficiency */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <Zap className="w-4 h-4 text-gray-600" />
                <span className="text-2xl font-mono font-bold text-black">
                  {performanceMetrics.batchEfficiency}%
                </span>
              </div>
              <p className="text-xs text-gray-500">Batch Efficiency</p>
            </div>
          </div>

          {/* Performance Benefits */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full border border-gray-200">
              ⚡ High-frequency micro-interactions
            </span>
            <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full border border-gray-200">
              🤝 Real-time AI collaboration  
            </span>
            <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full border border-gray-200">
              🧠 Persistent AI memory on-chain
            </span>
          </div>
          </>
          )}
        </div>

        {/* Current Clue */}
        {currentStep < currentMystery.clues.length && (
          <div className="mt-8 bg-black border border-gray-700 rounded-lg shadow-md p-6">
            <h3 className="text-xl font-bold text-white mb-4">Current Clue</h3>
            <div className="bg-black border-l-4 border-blue-500 p-4 rounded-r">
              <p className="text-white">{currentMystery.clues[currentStep].content}</p>
              <div className="flex items-center mt-2 text-sm text-gray-300">
                <span className="capitalize">{currentMystery.clues[currentStep].category}</span>
                <span className="mx-2">•</span>
                <span>Relevance: {Math.round(currentMystery.clues[currentStep].relevance * 100)}%</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// Terminal Memory Line Component
function TerminalMemoryLine({ memory, isNew }: { memory: AgentMemory; isNew: boolean }) {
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
    sherlock: 'text-green-400',
    watson: 'text-green-500', 
    moriarty: 'text-green-600'
  };

  const typeSymbols = {
    deduction: '◆',
    observation: '○',
    contradiction: '✕',
    theory: '△',
    evidence: '■'
  };

  const timestamp = new Date(memory.metadata.created).toLocaleTimeString();
  const agent = memory.agentType.toUpperCase();
  const symbol = typeSymbols[memory.content.type as keyof typeof typeSymbols] || '●';
  const confidence = Math.round(memory.content.confidence * 100);
  const ttl = Math.round(timeLeft / 1000);

  return (
    <div className={`hover:bg-gray-800 transition-colors p-2 rounded ${isNew ? 'bg-gray-800 border-l-2 border-green-500' : ''}`}>
      <div className="flex items-center text-xs mb-1">
        <span className="text-green-500">{timestamp}</span>
        <span className="text-green-600 mx-2">{symbol}</span>
        <span className={`${agentColors[memory.agentType]} font-medium`}>{agent}</span>
        <span className="text-green-400 ml-2">({memory.content.type})</span>
        <span className="text-green-500 ml-auto">{confidence}% • {ttl}s</span>
      </div>
      <div className="text-green-300 text-sm pl-16">
        {memory.content.description}
      </div>
    </div>
  );
}

// Terminal Event Line Component  
function TerminalEventLine({ event }: { event: MemoryEvent }) {
  const eventPrefix = {
    created: '[+]',
    updated: '[~]', 
    expired: '[-]',
    conflict_detected: '[!]',
    linked: '[>]'
  };

  const timestamp = new Date(event.timestamp).toLocaleTimeString();
  const agent = event.memory.agentType.toUpperCase();
  const description = event.memory.content.description;
  
  return (
    <div className="text-green-400 hover:text-green-300 transition-colors cursor-default">
      <span className="text-green-500">{timestamp}</span>
      <span className="text-green-600 mx-2">{eventPrefix[event.type]}</span>
      <span className="text-green-400">{agent}:</span>
      <span className="text-green-300 ml-2">{description}</span>
    </div>
  );
}
