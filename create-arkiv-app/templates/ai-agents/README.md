# My Arkiv App

🧠 **Collaborative AI agents powered by Arkiv blockchain**

Built with [create-arkiv-app](https://github.com/arkiv-network/create-arkiv-app) - the fastest way to build AI applications with persistent, collaborative memory.

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see your AI agents in action!

## ⚡ What You Get

- **🕵️ Detective AI agents solving mysteries together**
- **🔄 Real-time collaboration** - agents instantly share discoveries
- **⏰ Smart memory expiration** - old theories automatically fade away  
- **📊 Live performance metrics** - see Arkiv blockchain performance
- **🎯 Production ready** - TypeScript, Next.js, modern UI

## 🔧 Configuration

1. **Set up your Arkiv wallet:**
   ```bash
   cp .env.example .env.local
   # Add your ARKIV_PRIVATE_KEY and ARKIV_WALLET_ADDRESS
   ```

2. **Choose your mode:**
   - **Blockchain mode**: Set `NEXT_PUBLIC_USE_MOCK_CLIENT=false`
   - **Development mode**: Set `NEXT_PUBLIC_USE_MOCK_CLIENT=true`

## 🧠 Understanding the AI Agents

### Detective Agency Demo

- **Sherlock Holmes** - Master of deductive reasoning
- **Dr. Watson** - Medical expertise and data correlation  
- **Professor Moriarty** - Counter-intelligence and alternative theories

Watch them collaborate in real-time as they analyze clues and build collective intelligence!

## 📂 Project Structure

```
my-arkiv-app/
├── src/
│   ├── lib/
│   │   ├── arkiv/          # Arkiv blockchain client
│   │   ├── agents/         # AI agent classes
│   │   └── memory/         # Memory management
│   ├── app/
│   │   ├── page.tsx        # Home page
│   │   └── demo/           # Interactive demo
│   └── components/         # Reusable UI components
├── .env.local              # Your configuration
└── README.md              # This file
```

## 🎯 Key Features Demonstrated

- **✅ CRUD Operations** - Create, read, update, delete memories
- **⏰ TTL (Time-To-Live)** - Automatic memory expiration
- **📡 Real-time Subscriptions** - Instant agent notifications
- **🔍 Advanced Queries** - Semantic memory search

## 🌟 Next Steps

1. **Customize agents** - Edit `src/lib/agents/` to create your own AI personalities
2. **Add new memory types** - Extend the memory system for your use case
3. **Deploy live** - Your app is production-ready for Vercel/Netlify
4. **Scale up** - Add more agents, complex interactions, custom UI

## 📚 Learn More

- [Arkiv Documentation](https://docs.arkiv.network)
- [create-arkiv-app Guide](https://docs.arkiv.network/create-arkiv-app)
- [AI Agent Patterns](https://docs.arkiv.network/patterns/ai-agents)

## 🤝 Community

- [Discord](https://discord.gg/arkiv)
- [GitHub](https://github.com/arkiv-network)
- [Twitter](https://twitter.com/arkivnetwork)

---

**Built with ❤️ by the Arkiv community**
