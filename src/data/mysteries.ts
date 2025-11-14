import { Mystery } from '@/types/memory';

export const mysteries: Mystery[] = [
  {
    id: 'mystery_001',
    title: 'The Vanishing Violin',
    description: 'A priceless Stradivarius violin disappears from a locked music room during a concert.',
    difficulty: 'medium',
    clues: [
      {
        id: 'clue_001',
        content: 'Security cameras show no one entering or leaving the music room during the concert',
        category: 'physical',
        relevance: 0.8,
        isRedHerring: false
      },
      {
        id: 'clue_002', 
        content: 'The window in the music room was found slightly open',
        category: 'physical',
        relevance: 0.6,
        isRedHerring: false
      },
      {
        id: 'clue_003',
        content: 'A janitor reported seeing muddy footprints near the music building',
        category: 'testimonial',
        relevance: 0.7,
        isRedHerring: false
      },
      {
        id: 'clue_004',
        content: 'The violin case was left behind with a fake violin inside',
        category: 'physical',
        relevance: 0.9,
        isRedHerring: false
      },
      {
        id: 'clue_005',
        content: 'A suspicious person was seen near the parking lot with a large bag',
        category: 'testimonial',
        relevance: 0.3,
        isRedHerring: true
      },
      {
        id: 'clue_006',
        content: 'The music room key was found in the concert pianist\'s dressing room',
        category: 'physical',
        relevance: 0.4,
        isRedHerring: true
      }
    ],
    solution: {
      culprit: 'The Concert Pianist',
      method: 'Inside Job with Accomplice',
      motive: 'Financial desperation and insurance fraud',
      explanation: 'The pianist had access to the room and switched the violins during intermission. An accomplice outside received the real violin through the window. The muddy footprints and open window were staged to suggest an external theft.'
    }
  },
  {
    id: 'mystery_002',
    title: 'The Poisoned Professor',
    description: 'A university chemistry professor is found unconscious in his lab with signs of poisoning.',
    difficulty: 'hard',
    clues: [
      {
        id: 'clue_007',
        content: 'The professor\'s morning coffee cup contains traces of ricin',
        category: 'physical',
        relevance: 0.9,
        isRedHerring: false
      },
      {
        id: 'clue_008',
        content: 'A disgruntled graduate student was overheard arguing with the professor yesterday',
        category: 'testimonial',
        relevance: 0.6,
        isRedHerring: true
      },
      {
        id: 'clue_009',
        content: 'The professor had been receiving anonymous threatening letters',
        category: 'physical',
        relevance: 0.7,
        isRedHerring: false
      },
      {
        id: 'clue_010',
        content: 'Security footage shows the cleaning lady entering the lab at 6 AM',
        category: 'physical',
        relevance: 0.5,
        isRedHerring: false
      },
      {
        id: 'clue_011',
        content: 'The professor\'s research involved developing antidotes for biological weapons',
        category: 'circumstantial',
        relevance: 0.8,
        isRedHerring: false
      },
      {
        id: 'clue_012',
        content: 'A rival research team was competing for the same government contract',
        category: 'circumstantial',
        relevance: 0.6,
        isRedHerring: false
      }
    ],
    solution: {
      culprit: 'Foreign Intelligence Agent',
      method: 'Sophisticated poisoning operation',
      motive: 'Steal classified research and eliminate witness',
      explanation: 'A foreign agent, posing as cleaning staff, accessed the lab and poisoned the professor\'s coffee to steal his biological weapons antidote research. The threatening letters were meant to frame domestic threats.'
    }
  },
  {
    id: 'mystery_003',
    title: 'The Digital Ghost',
    description: 'A tech company\'s secure servers are hacked, but the security logs show no external intrusion.',
    difficulty: 'easy',
    clues: [
      {
        id: 'clue_013',
        content: 'No external network connections were made during the breach window',
        category: 'physical',
        relevance: 0.9,
        isRedHerring: false
      },
      {
        id: 'clue_014',
        content: 'Employee badge records show normal access patterns for all staff',
        category: 'physical',
        relevance: 0.7,
        isRedHerring: false
      },
      {
        id: 'clue_015',
        content: 'A recently fired IT administrator still had system access',
        category: 'circumstantial',
        relevance: 0.8,
        isRedHerring: false
      },
      {
        id: 'clue_016',
        content: 'The stolen data was cryptocurrency transaction records',
        category: 'physical',
        relevance: 0.6,
        isRedHerring: false
      },
      {
        id: 'clue_017',
        content: 'A janitor reported strange noises from the server room at midnight',
        category: 'testimonial',
        relevance: 0.2,
        isRedHerring: true
      }
    ],
    solution: {
      culprit: 'Recently Fired IT Administrator',
      method: 'Remote access using undiscovered backdoor',
      motive: 'Revenge and financial gain',
      explanation: 'The IT admin had planted a backdoor before being fired and used it to steal cryptocurrency records for personal gain and to damage the company.'
    }
  }
];

export function getMysteryById(id: string): Mystery | undefined {
  return mysteries.find(mystery => mystery.id === id);
}

export function getRandomMystery(): Mystery {
  const randomIndex = Math.floor(Math.random() * mysteries.length);
  return mysteries[randomIndex];
}

export function getRandomMysteryExcluding(excludeId?: string): Mystery {
  const availableMysteries = excludeId ? mysteries.filter(m => m.id !== excludeId) : mysteries;
  const randomIndex = Math.floor(Math.random() * availableMysteries.length);
  return availableMysteries[randomIndex] || mysteries[0];
}
