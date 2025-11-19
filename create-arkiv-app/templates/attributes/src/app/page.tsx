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
  const [isCreating, setIsCreating] = useState(false);
  const [isQuerying, setIsQuerying] = useState(false);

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

    setIsCreating(true);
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
      setIsCreating(false);
    }
  };

  // QUERY with attribute filters
  const queryTasks = async () => {
    setIsQuerying(true);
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
      setIsQuerying(false);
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
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-mono font-bold text-gray-900 mb-4">
            [ ARKIV ATTRIBUTES ]
          </h1>
          <p className="text-lg text-gray-600 font-sans">
            Master complex metadata and advanced filtering with Arkiv attributes
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Create Task Form */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">Create Task</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Title</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter task title..."
                  className="w-full p-3 rounded-lg bg-white text-gray-900 placeholder-gray-400 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Priority</label>
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask(prev => ({ ...prev, priority: parseInt(e.target.value) }))}
                  className="w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value={1}>1 - Low</option>
                  <option value={2}>2 - Low-Medium</option>
                  <option value={3}>3 - Medium</option>
                  <option value={4}>4 - High</option>
                  <option value={5}>5 - Critical</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Category</label>
                <select
                  value={newTask.category}
                  onChange={(e) => setNewTask(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="feature">Feature</option>
                  <option value="bug">Bug</option>
                  <option value="docs">Documentation</option>
                  <option value="test">Testing</option>
                  <option value="refactor">Refactor</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Assignee</label>
                <select
                  value={newTask.assignee}
                  onChange={(e) => setNewTask(prev => ({ ...prev, assignee: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="john">John</option>
                  <option value="sarah">Sarah</option>
                  <option value="mike">Mike</option>
                  <option value="lisa">Lisa</option>
                </select>
              </div>

              <button
                onClick={createTask}
                disabled={isCreating || !newTask.title.trim()}
                className="w-full px-6 py-4 bg-white border-2 border-indigo-500 text-indigo-600 hover:bg-indigo-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isCreating ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>

          {/* Query Filters */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 font-sans">Query Filters</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Category</label>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Categories</option>
                  <option value="feature">Feature</option>
                  <option value="bug">Bug</option>
                  <option value="docs">Documentation</option>
                  <option value="test">Testing</option>
                  <option value="refactor">Refactor</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Priority</label>
                <select
                  value={filters.priority}
                  onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Priorities</option>
                  <option value="high">High (4-5)</option>
                  <option value="medium">Medium (3)</option>
                  <option value="low">Low (1-2)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 font-sans">Assignee</label>
                <select
                  value={filters.assignee}
                  onChange={(e) => setFilters(prev => ({ ...prev, assignee: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Assignees</option>
                  <option value="john">John</option>
                  <option value="sarah">Sarah</option>
                  <option value="mike">Mike</option>
                  <option value="lisa">Lisa</option>
                </select>
              </div>

              <button
                onClick={queryTasks}
                disabled={isQuerying}
                className="w-full px-6 py-4 bg-white border-2 border-cyan-500 text-cyan-600 hover:bg-cyan-500 hover:text-white disabled:bg-gray-100 disabled:border-gray-300 disabled:text-gray-400 rounded-lg font-medium font-sans transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isQuerying ? 'Querying...' : 'Query Tasks'}
              </button>
            </div>
          </div>

          {/* Results */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 font-sans">Tasks ({tasks.length})</h2>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {tasks.length === 0 ? (
                <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="font-sans">No tasks found. Create some tasks and query them!</p>
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.entityKey}
                    className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-gray-900 font-sans">{task.title}</h3>
                      <span className={`px-2 py-1 rounded text-xs font-bold font-mono ${
                        task.priority >= 4 ? 'bg-red-100 text-red-600' :
                        task.priority === 3 ? 'bg-yellow-100 text-yellow-600' :
                        'bg-green-100 text-green-600'
                      }`}>
                        {getPriorityLabel(task.priority)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2 py-1 bg-blue-100 text-blue-600 rounded font-sans">
                        {task.category}
                      </span>
                      <span className="px-2 py-1 bg-purple-100 text-purple-600 rounded font-sans">
                        {task.assignee}
                      </span>
                      <span className="px-2 py-1 bg-green-100 text-green-600 rounded font-sans">
                        {task.status}
                      </span>
                    </div>

                    <a 
                      href={`https://explorer.mendoza.hoodi.arkiv.network/entity/${task.entityKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:text-blue-800 font-mono break-all cursor-pointer underline decoration-dotted hover:decoration-solid transition-colors"
                      title="View on Arkiv Explorer"
                    >
                      View on Explorer: {task.entityKey.substring(0, 20)}...
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Query Example */}
        <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 mb-4 font-sans">
            Attribute Query Magic
          </h3>
          <pre className="bg-gray-100 p-4 rounded text-sm font-mono text-gray-900 overflow-x-auto border">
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
          <p className="text-gray-700 mt-3 font-sans">
            <strong>Key insight:</strong> Attributes make your entities queryable like a database!
          </p>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-blue-800 text-sm font-sans">
              <strong>Explore More:</strong> Learn about rich attributes, metadata, and complex filtering in the{' '}
              <a 
                href="https://arkiv.network/docs#overview"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 underline decoration-dotted hover:decoration-solid transition-colors"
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
