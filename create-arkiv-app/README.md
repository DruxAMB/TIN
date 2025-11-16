# 🧠 create-arkiv-app

**The fastest way to build collaborative AI applications with Arkiv blockchain**

Create production-ready AI agents with persistent, collaborative memory in seconds.

## 🚀 Quick Start

```bash
npx create-arkiv-app@latest my-ai-app
cd my-ai-app
npm install
npm run dev
```

**That's it!** Open [http://localhost:3000](http://localhost:3000) to see your AI agents collaborating in real-time.

## ✨ What You Get

### 🕵️ **AI Detective Agency Template**
- **Sherlock Holmes** - Master of deductive reasoning  
- **Dr. Watson** - Medical expertise and data correlation
- **Professor Moriarty** - Counter-intelligence specialist
- **Real-time collaboration** - watch them solve mysteries together!

### ⚡ **Arkiv Integration**
- **CRUD Operations** - Create, read, update, delete memories
- **TTL (Time-To-Live)** - Smart memory expiration 
- **Real-time Subscriptions** - Instant agent notifications
- **Advanced Queries** - Semantic memory search

### 🎯 **Production Ready**
- **TypeScript** - Full type safety
- **Next.js 16** - Latest React features
- **Tailwind CSS** - Modern, responsive UI
- **Performance monitoring** - Live blockchain metrics

## 🛠️ CLI Options

```bash
npx create-arkiv-app@latest [project-name] [options]

Options:
  -t, --template <name>    Template (ai-agents, basic, chat)
  --typescript            Use TypeScript (default: true)
  --skip-install          Skip npm install
  -h, --help              Show help
```

### 📋 **Interactive Setup**

The CLI will prompt you for:
- **Project name** - Your app's name
- **Template choice** - AI agents, basic, or chat
- **TypeScript** - Enable/disable TypeScript
- **Demo inclusion** - Interactive showcase page
- **Network** - Testnet, mainnet, or custom

## 🎯 **Templates**

### 🕵️ **AI Agents (Recommended)**
```bash
npx create-arkiv-app@latest --template ai-agents
```
- Full detective agency simulation
- 3 collaborative AI agents
- Mystery-solving scenarios
- Real-time performance metrics

### 🤖 **Basic**
```bash
npx create-arkiv-app@latest --template basic
```
- Minimal agent framework
- Customizable agent classes
- Clean starting point

### ⚡ **Chat Agents**
```bash
npx create-arkiv-app@latest --template chat
```
- Real-time chat interface
- Multiple AI personalities
- Conversation memory

## 🔧 **Configuration**

### **Environment Setup**
```bash
# Copy and edit your environment
cp .env.example .env.local

# Add your Arkiv credentials
ARKIV_PRIVATE_KEY=your_private_key
ARKIV_WALLET_ADDRESS=your_wallet_address

# Choose mode
NEXT_PUBLIC_USE_MOCK_CLIENT=false  # Use real blockchain
# or
NEXT_PUBLIC_USE_MOCK_CLIENT=true   # Development mode
```

### **Network Options**
- **Testnet** - Free development (recommended)
- **Mainnet** - Production deployment
- **Custom** - Your own Arkiv network

## 📂 **Project Structure**

```
my-arkiv-app/
├── src/
│   ├── lib/
│   │   ├── agents/         # AI agent classes
│   │   ├── arkiv/          # Blockchain client
│   │   └── memory/         # Memory management
│   ├── app/
│   │   ├── page.tsx        # Home page
│   │   └── demo/           # Interactive demo
│   ├── data/               # Sample data
│   └── types/              # TypeScript definitions
├── .env.local              # Your configuration
└── README.md              # Your app's README
```

## 🌟 **Key Features Demonstrated**

- **✅ CRUD Operations** - Full memory lifecycle
- **⏰ TTL Management** - Automatic memory expiration  
- **📡 Real-time Sync** - Instant collaboration
- **🔍 Smart Queries** - Find relevant memories
- **📊 Performance** - Live blockchain metrics
- **🎨 Modern UI** - Clean, professional interface

## 🚀 **Deployment**

Your app is ready for production deployment:

```bash
npm run build  # Build for production
npm start      # Start production server
```

**Deploy to:**
- [Vercel](https://vercel.com) (recommended)
- [Netlify](https://netlify.com)
- [Railway](https://railway.app)
- Any Node.js hosting

## 🤝 **Community**

- **[Arkiv Documentation](https://docs.arkiv.network)**
- **[Discord Community](https://discord.gg/arkiv)**  
- **[GitHub](https://github.com/arkiv-network/create-arkiv-app)**
- **[Examples](https://github.com/arkiv-network/examples)**

## 📚 **Learn More**

### **Guides**
- [Building Your First AI Agent](https://docs.arkiv.network/guides/first-agent)
- [Memory Management Patterns](https://docs.arkiv.network/patterns/memory)
- [Real-time Collaboration](https://docs.arkiv.network/guides/collaboration)

### **API Reference**
- [Arkiv Client](https://docs.arkiv.network/api/client)
- [Agent Base Classes](https://docs.arkiv.network/api/agents)
- [Memory Types](https://docs.arkiv.network/api/memory)

## 🎯 **Next Steps**

1. **Customize agents** - Modify `src/lib/agents/` for your use case
2. **Add memory types** - Extend the memory system
3. **Create UI** - Build custom interfaces
4. **Deploy live** - Share with the world!

---

**Built with ❤️ by the Arkiv community**

*Create collaborative AI that remembers, learns, and grows together.*
