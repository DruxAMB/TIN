'use client';

import { useState, useEffect } from 'react';
import { Brain, Zap, Clock, Users } from 'lucide-react';

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <div className="min-h-screen bg-black">
      {/* Hero Section */}
      <div className="flex flex-col items-center justify-center min-h-screen px-4">
        <div className={`text-center transition-all duration-1000 ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <div className="flex flex-col items-center justify-center mb-6">
            <div className="flex items-center justify-center mb-2">
              <Brain className="w-16 h-16 text-white mr-4" />
              <h1 className="text-6xl font-bold text-white tracking-tight">
                TIN
              </h1>
            </div>
            <p className="text-lg text-gray-300">Temporal Intelligence Network</p>
          </div>
          
          <p className="text-xl text-gray-300 mb-12 max-w-3xl font-medium">
            AI agents with decentralized memory that remember, forget, learn from each other, 
            and form collective intelligence through Arkiv's data layer
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 max-w-4xl">
            <FeatureCard 
              icon={<Zap className="w-8 h-8" />}
              title="Real-time Collaboration"
              description="AI agents instantly share discoveries and build upon each other's insights"
            />
            <FeatureCard 
              icon={<Clock className="w-8 h-8" />}
              title="Natural Forgetting"
              description="Memories fade over time using TTL, mimicking human memory patterns"
            />
            <FeatureCard 
              icon={<Users className="w-8 h-8" />}
              title="Collective Intelligence"
              description="Network effects create intelligence greater than the sum of parts"
            />
          </div>

          <div className="flex gap-4 justify-center">
            <button 
              onClick={() => window.location.href = '/demo'}
              className="bg-white hover:bg-gray-200 text-black px-8 py-4 rounded-md text-lg font-medium transition-colors"
            >
              Watch Live Demo
            </button>
            <button 
              onClick={() => window.location.href = '/architecture'}
              className="border border-gray-600 hover:bg-gray-800 text-white px-8 py-4 rounded-md text-lg font-medium transition-colors"
            >
              Explore Architecture
            </button>
          </div>
        </div>
      </div>

      {/* Agent Showcase */}
      <div className="py-20 px-4 bg-gray-900">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-white text-center mb-16">Meet the Detective Agents</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <AgentCard 
              name="Sherlock Holmes"
              role="Pattern Analysis & Deduction"
              personality="Highly analytical, moderately collaborative, quite skeptical"
              specialties={['Pattern Recognition', 'Logical Deduction', 'Observation']}
            />
            <AgentCard 
              name="Dr. John Watson"
              role="Medical Expertise & Data Correlation"
              personality="Methodical, highly collaborative, low skepticism"
              specialties={['Medical Analysis', 'Data Correlation', 'Evidence Documentation']}
            />
            <AgentCard 
              name="Professor Moriarty"
              role="Counter-intelligence & Contradiction"
              personality="Highly analytical, low collaboration, extremely skeptical"
              specialties={['Contradiction Detection', 'Alternative Theories', 'Skeptical Analysis']}
            />
          </div>
        </div>
      </div>

      {/* Arkiv Integration Highlight */}
      <div className="py-20 px-4 bg-black border-t border-gray-800">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-8">Powered by Arkiv</h2>
          <p className="text-xl text-gray-300 mb-12">
            Leveraging all four core Arkiv features for unprecedented AI memory management
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ArkivFeature title="CRUD" description="Dynamic memory lifecycle management" />
            <ArkivFeature title="TTL" description="Adaptive memory expiration algorithms" />
            <ArkivFeature title="Subscriptions" description="Real-time agent communication" />
            <ArkivFeature title="Queries" description="Semantic search & pattern recognition" />
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="border border-gray-700 rounded-lg p-6 hover:border-gray-600 transition-all bg-gray-900">
      <div className="text-white mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
      <p className="text-gray-300">{description}</p>
    </div>
  );
}

function AgentCard({ name, role, personality, specialties }: {
  name: string;
  role: string;
  personality: string;
  specialties: string[];
}) {
  return (
    <div className="border border-gray-700 rounded-lg p-6 hover:border-gray-600 transition-all bg-gray-800">
      <div className="w-16 h-16 rounded-full bg-white mb-4 mx-auto" />
      <h3 className="text-xl font-semibold text-white mb-2 text-center">{name}</h3>
      <p className="text-gray-300 text-center mb-4">{role}</p>
      <p className="text-gray-400 text-sm mb-4">{personality}</p>
      <div className="space-y-1">
        {specialties.map((specialty, index) => (
          <div key={index} className="text-xs text-gray-300 bg-gray-700 rounded px-2 py-1">
            {specialty}
          </div>
        ))}
      </div>
    </div>
  );
}

function ArkivFeature({ title, description }: { title: string; description: string }) {
  return (
    <div className="text-center border border-gray-700 rounded-lg p-6 bg-gray-800">
      <div className="bg-white text-black font-bold text-lg rounded-md py-3 mb-3">{title}</div>
      <p className="text-gray-300 text-sm">{description}</p>
    </div>
  );
}
