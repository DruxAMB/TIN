#!/usr/bin/env node

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const inquirer = require('inquirer');
const { Command } = require('commander');
const validateProjectName = require('validate-npm-package-name');

const program = new Command();

console.log(chalk.cyan(`
┌─────────────────────────────────────┐
│  🧠 Create Arkiv App                │
│  Collaborative AI agents in seconds │
└─────────────────────────────────────┘
`));

program
  .name('create-arkiv-app')
  .description('Create collaborative AI applications with Arkiv blockchain')
  .version('1.0.0')
  .argument('[project-directory]', 'Directory to create the project in')
  .option('-t, --template <name>', 'Template to use (ai-agents, basic)', 'ai-agents')
  .option('--typescript', 'Use TypeScript template', true)
  .option('--skip-install', 'Skip package installation')
  .action(async (projectDirectory, options) => {
    try {
      await createApp(projectDirectory, options);
    } catch (error) {
      console.error(chalk.red('❌ Error creating app:'), error.message);
      process.exit(1);
    }
  });

async function createApp(projectDirectory, options) {
  let projectName = projectDirectory;

  // If no project name provided, prompt for it
  if (!projectName) {
    const { name } = await inquirer.prompt([
      {
        type: 'input',
        name: 'name',
        message: '📦 What is your project name?',
        default: 'my-arkiv-app',
        validate: (input) => {
          const validation = validateProjectName(input);
          if (validation.validForNewPackages) {
            return true;
          }
          return validation.errors?.join(', ') || 'Invalid project name';
        }
      }
    ]);
    projectName = name;
  }

  // Additional prompts for configuration
  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'template',
      message: '🎯 Which template would you like to use?',
      choices: [
        { name: ' CRUD Operations (Hello World)', value: 'crud' },
        { name: '⏰ TTL & Expiration (Proposals)', value: 'ttl' },
        { name: '🔍 Advanced Queries (Vote Tally)', value: 'queries' },
        { name: '📡 Real-time Subscriptions (Live Events)', value: 'subscriptions' },
        { name: '🏷️  Rich Attributes (Task Manager)', value: 'attributes' }
      ],
      default: 'crud'
    },
    {
      type: 'confirm',
      name: 'typescript',
      message: '📘 Use TypeScript?',
      default: true
    },
    {
      type: 'confirm',
      name: 'includeDemo',
      message: '🎭 Include interactive demo page?',
      default: true
    },
    {
      type: 'list',
      name: 'network',
      message: '🌐 Which Arkiv network?',
      choices: [
        { name: 'Mendoza Testnet (Recommended for development)', value: 'testnet' },
        { name: 'Mainnet (Production)', value: 'mainnet' },
        { name: 'Custom Network', value: 'custom' }
      ],
      default: 'testnet'
    }
  ]);

  const projectPath = path.resolve(projectName);
  
  // Check if directory already exists
  if (fs.existsSync(projectPath)) {
    console.error(chalk.red(`❌ Directory ${projectName} already exists.`));
    process.exit(1);
  }

  console.log(chalk.blue(`\n🚀 Creating ${projectName} with Arkiv...`));
  
  // Create project directory
  fs.ensureDirSync(projectPath);
  
  // Copy template files
  const templatePath = path.join(__dirname, 'templates', answers.template);
  await copyTemplate(templatePath, projectPath, {
    projectName,
    ...answers
  });

  // Generate package.json
  await generatePackageJson(projectPath, projectName, answers);
  
  // Generate environment files
  await generateEnvFiles(projectPath, answers);
  
  // Generate README
  await generateReadme(projectPath, projectName, answers);

  console.log(chalk.green(`\n✅ Successfully created ${projectName}!`));
  console.log(chalk.cyan('\n🎯 Next steps:'));
  console.log(chalk.white(`  cd ${projectName}`));
  console.log(chalk.white(`  npm install`));
  console.log(chalk.white(`  npm run dev`));
  
  console.log(chalk.yellow('\n⚡ Quick start:'));
  console.log(chalk.white('  1. Set up your Arkiv wallet credentials in .env.local'));
  console.log(chalk.white('  2. Run the demo to see AI agents collaborate in real-time'));
  console.log(chalk.white('  3. Customize agents in src/lib/agents/'));
  
  console.log(chalk.magenta('\n🧠 Happy building with Arkiv! 🚀'));
}

async function copyTemplate(templatePath, projectPath, config) {
  const templateExists = await fs.pathExists(templatePath);
  if (!templateExists) {
    throw new Error(`Template ${config.template} not found`);
  }
  
  await fs.copy(templatePath, projectPath, {
    filter: (src) => {
      // Skip certain files
      const basename = path.basename(src);
      return !['node_modules', '.git', '.next', 'package-lock.json'].includes(basename);
    }
  });
}

async function generatePackageJson(projectPath, projectName, config) {
  const packageJson = {
    name: projectName,
    version: "0.1.0",
    private: true,
    description: `Collaborative AI application built with Arkiv blockchain`,
    scripts: {
      dev: "next dev",
      build: "next build",
      start: "next start",
      lint: "next lint",
      "test:agents": "node scripts/test-agents.js"
    },
    dependencies: {
      "@arkiv-network/sdk": "^0.4.4",
      "@react-three/drei": "^10.7.7",
      "@react-three/fiber": "^9.4.0",
      "@types/three": "^0.181.0",
      "lucide-react": "^0.553.0",
      "next": "16.0.3",
      "react": "19.2.0",
      "react-dom": "19.2.0",
      "three": "^0.181.1",
      "zustand": "^5.0.8"
    },
    devDependencies: {
      "@tailwindcss/postcss": "^4",
      "@types/node": "^20",
      "@types/react": "^19", 
      "@types/react-dom": "^19",
      "eslint": "^9",
      "eslint-config-next": "16.0.3",
      "tailwindcss": "^4",
      "typescript": "^5"
    }
  };

  if (!config.typescript) {
    delete packageJson.devDependencies.typescript;
    delete packageJson.devDependencies["@types/node"];
    delete packageJson.devDependencies["@types/react"];
    delete packageJson.devDependencies["@types/react-dom"];
  }

  await fs.writeJson(path.join(projectPath, 'package.json'), packageJson, { spaces: 2 });
}

async function generateEnvFiles(projectPath, config) {
  const envExample = `# Arkiv Configuration
NEXT_PUBLIC_ARKIV_NETWORK=${config.network}
${config.network === 'testnet' ? 'NEXT_PUBLIC_ARKIV_RPC_URL=https://rpc.mendoza.hoodi.arkiv.network' : '# NEXT_PUBLIC_ARKIV_RPC_URL=your-rpc-url'}

# Arkiv Wallet (Required for blockchain transactions)
ARKIV_PRIVATE_KEY=your_private_key_here
ARKIV_WALLET_ADDRESS=your_wallet_address_here

# Optional: Mock mode for development without wallet
NEXT_PUBLIC_USE_MOCK_CLIENT=false

# Demo Configuration
NEXT_PUBLIC_DEMO_SPEED=3000
NEXT_PUBLIC_ENABLE_PERFORMANCE_METRICS=true
`;

  const envLocal = `# Copy this file to .env.local and fill in your actual values

# Arkiv Configuration
NEXT_PUBLIC_ARKIV_NETWORK=${config.network}
${config.network === 'testnet' ? 'NEXT_PUBLIC_ARKIV_RPC_URL=https://rpc.mendoza.hoodi.arkiv.network' : '# NEXT_PUBLIC_ARKIV_RPC_URL='}

# Add your Arkiv wallet credentials here:
# ARKIV_PRIVATE_KEY=
# ARKIV_WALLET_ADDRESS=

# For development without wallet, set to true:
NEXT_PUBLIC_USE_MOCK_CLIENT=true

# Demo settings
NEXT_PUBLIC_DEMO_SPEED=3000
NEXT_PUBLIC_ENABLE_PERFORMANCE_METRICS=true
`;

  await fs.writeFile(path.join(projectPath, '.env.example'), envExample);
  await fs.writeFile(path.join(projectPath, '.env.local'), envLocal);
}

async function generateReadme(projectPath, projectName, config) {
  const readme = `# ${projectName}

🧠 **Collaborative AI agents powered by Arkiv blockchain**

Built with [create-arkiv-app](https://github.com/arkiv-network/create-arkiv-app) - the fastest way to build AI applications with persistent, collaborative memory.

## 🚀 Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) to see your AI agents in action!

## ⚡ What You Get

- **${config.template === 'ai-agents' ? '🕵️ Detective AI agents solving mysteries together' : '🤖 Basic collaborative AI agent framework'}**
- **🔄 Real-time collaboration** - agents instantly share discoveries
- **⏰ Smart memory expiration** - old theories automatically fade away
- **📊 Live performance metrics** - see Arkiv blockchain performance
- **🎯 Production ready** - TypeScript, Next.js, modern UI

## 🔧 Configuration

1. **Set up your Arkiv wallet:**
   \`\`\`bash
   cp .env.example .env.local
   # Add your ARKIV_PRIVATE_KEY and ARKIV_WALLET_ADDRESS
   \`\`\`

2. **Choose your mode:**
   - **Blockchain mode**: Set \`NEXT_PUBLIC_USE_MOCK_CLIENT=false\`
   - **Development mode**: Set \`NEXT_PUBLIC_USE_MOCK_CLIENT=true\`

## 🧠 Understanding the AI Agents

${config.template === 'ai-agents' ? `
### Detective Agency Demo

- **Sherlock Holmes** - Master of deductive reasoning
- **Dr. Watson** - Medical expertise and data correlation  
- **Professor Moriarty** - Counter-intelligence and alternative theories

Watch them collaborate in real-time as they analyze clues and build collective intelligence!
` : `
### Your AI Agents

Customize your agents in \`src/lib/agents/\`:
- Add new agent types
- Modify collaboration patterns
- Create custom memory types
`}

## 📂 Project Structure

\`\`\`
${projectName}/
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
\`\`\`

## 🎯 Key Features Demonstrated

- **✅ CRUD Operations** - Create, read, update, delete memories
- **⏰ TTL (Time-To-Live)** - Automatic memory expiration
- **📡 Real-time Subscriptions** - Instant agent notifications
- **🔍 Advanced Queries** - Semantic memory search

## 🌟 Next Steps

1. **Customize agents** - Edit \`src/lib/agents/\` to create your own AI personalities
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
`;

  await fs.writeFile(path.join(projectPath, 'README.md'), readme);
}

if (require.main === module) {
  program.parse();
}

module.exports = { createApp };
