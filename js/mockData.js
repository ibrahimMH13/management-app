// Mock Data Store
export class MockDataStore {
    constructor() {
      this.initializeMockData();
    }
  
    initializeMockData() {
      // Initialize with sample data if not exists
      if (!localStorage.getItem('tasks')) {
        const sampleTasks = [
          {
            id: '1',
            title: 'Design homepage mockup',
            description: 'Create wireframes and high-fidelity mockups for the new homepage',
            due_date: '2025-09-05T10:00:00Z',
            created_date: '2025-08-28T09:00:00Z',
            status: 'pending',
            priority: 'high',
            assigned_to: '1',
            created_by: '1'
          },
          {
            id: '2',
            title: 'Set up database schema',
            description: 'Define tables and relationships for the task management system',
            due_date: '2025-08-30T15:00:00Z',
            created_date: '2025-08-28T10:00:00Z',
            status: 'overdue',
            priority: 'medium',
            assigned_to: '2',
            created_by: '1'
          },
          {
            id: '3',
            title: 'Write API documentation',
            description: 'Document all REST endpoints with examples',
            due_date: '2025-09-10T12:00:00Z',
            created_date: '2025-08-29T08:00:00Z',
            status: 'completed',
            priority: 'low',
            assigned_to: '3',
            created_by: '2'
          }
        ];
        localStorage.setItem('tasks', JSON.stringify(sampleTasks));
      }
  
      if (!localStorage.getItem('users')) {
        const sampleUsers = [
          { id: '1', name: 'John Doe', email: 'john@company.com', avatar_url: '/avatars/john.jpg' },
          { id: '2', name: 'Jane Smith', email: 'jane@company.com', avatar_url: '/avatars/jane.jpg' },
          { id: '3', name: 'Bob Wilson', email: 'bob@company.com', avatar_url: '/avatars/bob.jpg' }
        ];
        localStorage.setItem('users', JSON.stringify(sampleUsers));
      }
    }
  
    getTasks() {
      return JSON.parse(localStorage.getItem('tasks') || '[]');
    }
  
    getUsers() {
      return JSON.parse(localStorage.getItem('users') || '[]');
    }
  
    updateTask(taskId, updates) {
      const tasks = this.getTasks();
      const taskIndex = tasks.findIndex(task => task.id === taskId);
      
      if (taskIndex === -1) {
        throw new Error(`Task with ID ${taskId} not found`);
      }
  
      tasks[taskIndex] = { ...tasks[taskIndex], ...updates };
      localStorage.setItem('tasks', JSON.stringify(tasks));
      return tasks[taskIndex];
    }
  
    createTask(taskData) {
      const tasks = this.getTasks();
      const newTask = {
        id: Date.now().toString(),
        created_date: new Date().toISOString(),
        status: 'pending',
        ...taskData
      };
      tasks.unshift(newTask);
      localStorage.setItem('tasks', JSON.stringify(tasks));
      return newTask;
    }
  
    deleteTask(taskId) {
      const tasks = this.getTasks();
      const filteredTasks = tasks.filter(task => task.id !== taskId);
      localStorage.setItem('tasks', JSON.stringify(filteredTasks));
      return true;
    }
  }
  
  // Mock API Service
 export class MockTaskAPI {
    constructor() {
      this.dataStore = new MockDataStore();
    }
  
    // Simulate network delay
    async simulateDelay(min = 200, max = 800) {
      const delay = Math.random() * (max - min) + min;
      return new Promise(resolve => setTimeout(resolve, delay));
    }
  
    async getTasks(filters = {}) {
      await this.simulateDelay();
      
      let tasks = this.dataStore.getTasks();
      const users = this.dataStore.getUsers();
  
      // Add user names to tasks
      tasks = tasks.map(task => {
        const user = users.find(u => u.id === task.assigned_to);
        return {
          ...task,
          assigned_to_name: user ? user.name : 'Unassigned'
        };
      });
  
      // Apply filters
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        tasks = tasks.filter(task => 
          task.title.toLowerCase().includes(searchLower) ||
          task.description.toLowerCase().includes(searchLower)
        );
      }
  
      if (filters.status && filters.status !== 'all') {
        tasks = tasks.filter(task => task.status === filters.status);
      }
  
      if (filters.assignee) {
        tasks = tasks.filter(task => task.assigned_to === filters.assignee);
      }
  
      if (filters.priority) {
        tasks = tasks.filter(task => task.priority === filters.priority);
      }
  
      // Update overdue status
      const now = new Date();
      tasks = tasks.map(task => {
        if (task.status !== 'completed' && new Date(task.due_date) < now) {
          task.status = 'overdue';
        }
        return task;
      });
  
      return tasks;
    }
  
    async updateTask(taskId, updates) {
      await this.simulateDelay();
  
      // Add timestamp for completion
      if (updates.status === 'completed') {
        updates.completed_date = new Date().toISOString();
      } else if (updates.status === 'pending') {
        updates.completed_date = null;
      }
  
      return this.dataStore.updateTask(taskId, updates);
    }
  
    async createTask(taskData) {
      await this.simulateDelay();
      return this.dataStore.createTask(taskData);
    }
  
    async deleteTask(taskId) {
      await this.simulateDelay();
      return this.dataStore.deleteTask(taskId);
    }
  
    async getUsers() {
      await this.simulateDelay(100, 300);
      return this.dataStore.getUsers();
    }
  }

