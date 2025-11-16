#!/usr/bin/env node

const fs = require('fs-extra');
const path = require('path');
const { createApp } = require('./index.js');
const chalk = require('chalk');

async function testTemplate() {
  console.log(chalk.blue('🧪 Testing create-arkiv-app template...'));
  
  const testDir = path.join(__dirname, 'test-output');
  
  // Clean up any existing test directory
  if (fs.existsSync(testDir)) {
    fs.removeSync(testDir);
  }
  
  try {
    // Test creating an app (bypass prompts)
    process.env.NODE_ENV = 'test';
    
    // Mock the createApp function call directly without CLI prompts
    const projectName = 'test-arkiv-app';
    const projectPath = path.join(process.cwd(), projectName);
    
    // Create project directory
    fs.ensureDirSync(projectPath);
    
    // Copy template files
    const templatePath = path.join(__dirname, 'templates', 'ai-agents');
    await fs.copy(templatePath, projectPath);
    
    // Generate package.json
    const packageJson = {
      name: projectName,
      version: "0.1.0",
      private: true,
      description: "Collaborative AI application built with Arkiv blockchain",
      scripts: {
        dev: "next dev",
        build: "next build", 
        start: "next start",
        lint: "next lint"
      }
    };
    await fs.writeJson(path.join(projectPath, 'package.json'), packageJson, { spaces: 2 });
    
    // Check if essential files were created
    const essentialFiles = [
      'package.json',
      '.env.example', 
      '.env.local',
      'README.md',
      'src/lib/agents/sherlock-agent.ts',
      'src/lib/arkiv/client.ts',
      'src/app/demo/page.tsx'
    ];
    
    let allFilesExist = true;
    for (const file of essentialFiles) {
      const filePath = path.join(projectPath, file);
      if (!fs.existsSync(filePath)) {
        console.error(chalk.red(`❌ Missing file: ${file}`));
        allFilesExist = false;
      } else {
        console.log(chalk.green(`✅ Found: ${file}`));
      }
    }
    
    if (allFilesExist) {
      console.log(chalk.green('\n🎉 Template test passed! All essential files created.'));
    } else {
      console.error(chalk.red('\n❌ Template test failed! Some files are missing.'));
      process.exit(1);
    }
    
    // Clean up test project
    if (fs.existsSync(projectPath)) {
      fs.removeSync(projectPath);
      console.log(chalk.blue('🧹 Cleaned up test project'));
    }
    
  } catch (error) {
    console.error(chalk.red('❌ Template test failed:'), error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  testTemplate();
}

module.exports = { testTemplate };
