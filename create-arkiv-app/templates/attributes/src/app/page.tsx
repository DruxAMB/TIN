'use client';

import { useState } from 'react';
import { createWalletClient, createPublicClient, http } from '@arkiv-network/sdk';
import { privateKeyToAccount } from '@arkiv-network/sdk/accounts';
import { mendoza } from '@arkiv-network/sdk/chains';
import { stringToPayload } from '@arkiv-network/sdk/utils';
import { eq, gt, lt } from '@arkiv-network/sdk/query';

interface TaskItem {
  entityKey: string;
  title: string;
  priority: number;
  category: string;
  status: string;
  assignee: string;
  created: number;
}

export default function AttributesExample() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [newTask, setNewTask] = useState({
    title: '',
    priority: 3,
    category: 'feature',
    assignee: 'john'
  });
  const [filters, setFilters] = useState({
    category: '',
    priority: '',
    status: '',
    assignee: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  // Initialize Arkiv clients
  const privateKey = process.env.NEXT_PUBLIC_PRIVATE_KEY || process.env.NEXT_PUBLIC_ARKIV_PRIVATE_KEY;
  
  if (!privateKey) {
    throw new Error('Missing NEXT_PUBLIC_PRIVATE_KEY or NEXT_PUBLIC_ARKIV_PRIVATE_KEY in environment variables');
  }

  const walletClient = createWalletClient({
    chain: mendoza,
    transport: http(),
    account: privateKeyToAccount(privateKey as `0x${string}`),
  });

  const publicClient = createPublicClient({
    chain: mendoza,
    transport: http(),
  });

  // CREATE task with rich attributes
  const createTask = async () => {
    if (!newTask.title.trim()) return;

    setIsLoading(true);
    try {
      const { entityKey, txHash } = await walletClient.createEntity({
        payload: stringToPayload(`Task: ${newTask.title}`),
        contentType: 'text/plain',
        attributes: [
          { key: 'type', value: 'task' },
          { key: 'title', value: newTask.title },
          { key: 'priority', value: newTask.priority.toString() },
          { key: 'category', value: newTask.category },
          { key: 'status', value: 'open' },
          { key: 'assignee', value: newTask.assignee },
          { key: 'created', value: Date.now().toString() },
          { key: 'project', value: 'arkiv_demo' },
          { key: 'version', value: '1.0' }
        ],
        expiresIn: 7200, // 2 hours
      });

      // Add to local state
      const task: TaskItem = {
        entityKey,
        title: newTask.title,
        priority: newTask.priority,
        category: newTask.category,
        status: 'open',
        assignee: newTask.assignee,
        created: Date.now()
      };

      setTasks(prev => [...prev, task]);
      setNewTask({ title: '', priority: 3, category: 'feature', assignee: 'john' });

      console.log('✅ Task created with attributes:', { entityKey, txHash });
    } catch (error) {
      console.error('❌ Create task failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // QUERY with attribute filters
  const queryTasks = async () => {
    setIsLoading(true);
    try {
      let query = publicClient.buildQuery().where([eq('type', 'task')]);

      // Add filters based on user selection
      const conditions = [eq('type', 'task')];
      
      if (filters.category) {
        conditions.push(eq('category', filters.category));
      }
      if (filters.status) {
        conditions.push(eq('status', filters.status));
      }
      if (filters.assignee) {
        conditions.push(eq('assignee', filters.assignee));
      }
      if (filters.priority) {
        if (filters.priority === 'high') {
          conditions.push(gt('priority', '3'));
        } else if (filters.priority === 'low') {
          conditions.push(lt('priority', '3'));
        }
      }

      const results = await publicClient
        .buildQuery()
        .where(conditions)
        .withAttributes(true)
        .withPayload(true)
        .fetch();

      // Process results
      const queriedTasks: TaskItem[] = results.entities.map(entity => {
        const attrs = Object.fromEntries(entity.attributes.map(a => [a.key, a.value]));
        return {
          entityKey: entity.key,
          title: String(attrs.title || 'Unknown'),
          priority: parseInt(String(attrs.priority)) || 1,
          category: String(attrs.category || 'unknown'),
          status: String(attrs.status || 'unknown'),
          assignee: String(attrs.assignee || 'unassigned'),
          created: parseInt(String(attrs.created)) || Date.now()
        };
      });

      setTasks(queriedTasks);
      console.log('✅ Query results:', { count: queriedTasks.length, filters });
    } catch (error) {
      console.error('❌ Query failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 4) return 'text-red-400 bg-red-900/30';
    if (priority === 3) return 'text-yellow-400 bg-yellow-900/30';
    return 'text-green-400 bg-green-900/30';
  };

  const getPriorityLabel = (priority: number) => {
    if (priority >= 4) return 'HIGH';
    if (priority === 3) return 'MEDIUM';
    return 'LOW';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 to-cyan-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            🏷️ Arkiv Attributes Example
          </h1>
          <p className="text-xl text-indigo-200">
            Master complex metadata and advanced filtering with Arkiv attributes
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Create Task Form */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 space-y-6">
            <h2 className="text-2xl font-bold text-white">📝 Create Task</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-2">Title</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter task title..."
                  className="w-full p-3 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">Priority</label>
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask(prev => ({ ...prev, priority: parseInt(e.target.value) }))}
                  className="w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  <option value={1}>1 - Low</option>
                  <option value={2}>2 - Low-Medium</option>
                  <option value={3}>3 - Medium</option>
                  <option value={4}>4 - High</option>
                  <option value={5}>5 - Critical</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">Category</label>
                <select
                  value={newTask.category}
                  onChange={(e) => setNewTask(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  <option value="feature">🚀 Feature</option>
                  <option value="bug">🐛 Bug</option>
                  <option value="docs">📚 Documentation</option>
                  <option value="test">🧪 Testing</option>
                  <option value="refactor">🔧 Refactor</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">Assignee</label>
                <select
                  value={newTask.assignee}
                  onChange={(e) => setNewTask(prev => ({ ...prev, assignee: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  <option value="john">👨‍💻 John</option>
                  <option value="sarah">👩‍💻 Sarah</option>
                  <option value="mike">👨‍💻 Mike</option>
                  <option value="lisa">👩‍💻 Lisa</option>
                </select>
              </div>

              <button
                onClick={createTask}
                disabled={isLoading || !newTask.title.trim()}
                className="w-full px-6 py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
              >
                {isLoading ? '⏳ Creating...' : '✨ Create Task'}
              </button>
            </div>
          </div>

          {/* Query Filters */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 space-y-6">
            <h2 className="text-2xl font-bold text-white">🔍 Query Filters</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-2">Category</label>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="">All Categories</option>
                  <option value="feature">🚀 Feature</option>
                  <option value="bug">🐛 Bug</option>
                  <option value="docs">📚 Documentation</option>
                  <option value="test">🧪 Testing</option>
                  <option value="refactor">🔧 Refactor</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">Priority</label>
                <select
                  value={filters.priority}
                  onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="">All Priorities</option>
                  <option value="high">High (4-5)</option>
                  <option value="medium">Medium (3)</option>
                  <option value="low">Low (1-2)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="">All Statuses</option>
                  <option value="open">📭 Open</option>
                  <option value="in-progress">⚡ In Progress</option>
                  <option value="completed">✅ Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">Assignee</label>
                <select
                  value={filters.assignee}
                  onChange={(e) => setFilters(prev => ({ ...prev, assignee: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="">All Assignees</option>
                  <option value="john">👨‍💻 John</option>
                  <option value="sarah">👩‍💻 Sarah</option>
                  <option value="mike">👨‍💻 Mike</option>
                  <option value="lisa">👩‍💻 Lisa</option>
                </select>
              </div>

              <button
                onClick={queryTasks}
                disabled={isLoading}
                className="w-full px-6 py-4 bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-500 text-white rounded-lg font-semibold transition-colors"
              >
                {isLoading ? '⏳ Querying...' : '🔍 Query Tasks'}
              </button>
            </div>
          </div>

          {/* Results */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">📋 Tasks ({tasks.length})</h2>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {tasks.length === 0 ? (
                <div className="text-center py-8 text-white/70">
                  No tasks found. Create some tasks and query them!
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.entityKey}
                    className="p-4 bg-white/10 rounded-lg border border-white/20 space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-white">{task.title}</h3>
                      <span className={`px-2 py-1 rounded text-xs font-bold ${getPriorityColor(task.priority)}`}>
                        {getPriorityLabel(task.priority)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2 py-1 bg-blue-900/50 text-blue-200 rounded">
                        📂 {task.category}
                      </span>
                      <span className="px-2 py-1 bg-purple-900/50 text-purple-200 rounded">
                        👤 {task.assignee}
                      </span>
                      <span className="px-2 py-1 bg-green-900/50 text-green-200 rounded">
                        📌 {task.status}
                      </span>
                    </div>

                    <a 
                      href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${task.entityKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono text-blue-400 hover:text-blue-300 break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                      title="View on Arkiv Explorer"
                    >
                      🔗 {task.entityKey.substring(0, 30)}...
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Query Example */}
        <div className="mt-8 p-6 bg-purple-900/20 rounded-lg border border-purple-500/30">
          <h3 className="text-xl font-bold text-purple-200 mb-3">
            🎯 Attribute Query Magic:
          </h3>
          <pre className="bg-black/30 p-4 rounded text-sm font-mono text-purple-100 overflow-x-auto">
{`// Complex multi-attribute query
const results = await publicClient.buildQuery()
  .where([
    eq('type', 'task'),
    eq('category', 'feature'),
    gt('priority', '3'),
    eq('assignee', 'john')
  ])
  .withAttributes(true)
  .fetch();`}
          </pre>
          <p className="text-purple-200 mt-3">
            💡 <strong>Key insight:</strong> Attributes make your entities queryable like a database!
          </p>
          
          <div className="mt-4 p-3 bg-blue-900/30 rounded-lg border border-blue-500/30">
            <p className="text-blue-200 text-sm">
              📚 <strong>Explore More:</strong> Learn about rich attributes, metadata, and complex filtering in the{' '}
              <a 
                href="https://arkiv.network/docs#overview"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-300 hover:text-blue-200 underline decoration-dotted hover:decoration-solid transition-colors"
              >
                official Arkiv documentation
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
