import { MockTaskAPI } from "./mockData.js";

export class TaskListManager {
    constructor() {
      this.api = new MockTaskAPI();
      this.taskListContainer = document.getElementById('task-list-container');
      this.statsContainer = document.getElementById('task-stats');
      this.loadingIndicator = document.getElementById('loading-indicator');
      
      this.currentFilters = {
        search: '',
        status: 'all',
        assignee: '',
        priority: ''
      };
      
      this.init();
    }
  
    async init() {
      try {
        this.showLoading(true);
        this.setupEventListeners();
        await this.loadTaskList();
        this.setupPeriodicRefresh();
        
      } catch (error) {
        this.showErrorMessage('Failed to initialize task manager');
        console.error('Initialization error:', error);
      } finally {
        this.showLoading(false);
      }
    }
  
    setupEventListeners() {
      this.taskListContainer.addEventListener('change', (event) => {
        if (event.target.classList.contains('task-complete-checkbox')) {
          this.handleTaskCompletion(event.target);
        }
      });
  
      // Search input
      const searchInput = document.getElementById('task-search');
      if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (event) => {
          clearTimeout(searchTimeout);
          searchTimeout = setTimeout(() => {
            this.currentFilters.search = event.target.value;
            this.loadTaskList();
          }, 300);
        });
      }
  
      // Filter dropdowns
      const statusFilter = document.getElementById('status-filter');
      const assigneeFilter = document.getElementById('assignee-filter');
      const priorityFilter = document.getElementById('priority-filter');
  
      if (statusFilter) {
        statusFilter.addEventListener('change', (event) => {
          this.currentFilters.status = event.target.value;
          this.loadTaskList();
        });
      }
  
      if (assigneeFilter) {
        assigneeFilter.addEventListener('change', (event) => {
          this.currentFilters.assignee = event.target.value;
          this.loadTaskList();
        });
      }
  
      if (priorityFilter) {
        priorityFilter.addEventListener('change', (event) => {
          this.currentFilters.priority = event.target.value;
          this.loadTaskList();
        });
      }
  
      // Add task button
      const addTaskBtn = document.getElementById('add-task-btn');
      if (addTaskBtn) {
        addTaskBtn.addEventListener('click', () => {
          this.showTaskForm();
        });
      }
    }
  
    async handleTaskCompletion(checkbox) {
      const taskCard = checkbox.closest('.task-card');
      const taskId = taskCard.dataset.taskId;
      const isCompleted = checkbox.checked;
  
      try {
        // Add loading state with Tailwind classes
        taskCard.classList.add('pointer-events-none');
        taskCard.style.opacity = '0.6';
        
        const updatedTask = await this.api.updateTask(taskId, {
          status: isCompleted ? 'completed' : 'pending'
        });
        
        // Update the task card UI
        this.updateTaskCardUI(taskCard, updatedTask);
        
        // Refresh task stats
        await this.updateTaskStats();
        
        // Show success feedback
        this.showSuccessMessage(
          `Task "${updatedTask.title}" ${isCompleted ? 'completed' : 'reopened'} successfully`
        );
        
      } catch (error) {
        // Revert checkbox state on error
        checkbox.checked = !isCompleted;
        this.showErrorMessage('Failed to update task. Please try again.');
        console.error('Task update error:', error);
        
      } finally {
        // Remove loading state
        taskCard.classList.remove('pointer-events-none');
        taskCard.style.opacity = '1';
      }
    }
  
    updateTaskCardUI(taskCard, updatedTask) {
      const title = taskCard.querySelector('h3');
      const statusBadge = taskCard.querySelector('[data-status-badge]');
      
      if (updatedTask.status === 'completed') {
        // Add completed styling
        taskCard.classList.add('opacity-75');
        title.classList.add('line-through', 'text-gray-500');
        title.classList.remove('text-gray-900');
        
        // Update status badge
        if (statusBadge) {
          statusBadge.className = 'inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide bg-green-100 text-green-800';
          statusBadge.textContent = 'completed';
        }
        
        // Update border color
        taskCard.classList.remove('border-l-gray-500', 'border-l-red-500');
        taskCard.classList.add('border-l-green-500');
        
      } else {
        // Remove completed styling
        taskCard.classList.remove('opacity-75');
        title.classList.remove('line-through', 'text-gray-500');
        title.classList.add('text-gray-900');
        
        // Update status badge
        if (statusBadge) {
          statusBadge.className = 'inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide bg-gray-100 text-gray-800';
          statusBadge.textContent = 'pending';
        }
        
        // Update border color
        taskCard.classList.remove('border-l-green-500', 'border-l-red-500');
        taskCard.classList.add('border-l-gray-500');
      }
    }
  
    async loadTaskList() {
      try {
        this.showLoading(true);
        const tasks = await this.api.getTasks(this.currentFilters);
        this.renderTaskList(tasks);
        await this.updateTaskStats();
        
      } catch (error) {
        this.showErrorMessage('Failed to load tasks');
        console.error('Load tasks error:', error);
      } finally {
        this.showLoading(false);
      }
    }
  
    renderTaskList(tasks) {
      if (!this.taskListContainer) return;
  
      if (tasks.length === 0) {
        this.taskListContainer.innerHTML = `
          <div class="text-center p-16 text-gray-500">
            <div class="w-16 h-16 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center text-gray-400">
              <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
            </div>
            <h3 class="text-xl font-semibold text-gray-700 mb-2">No tasks found</h3>
            <p class="mb-6">Create your first task to get started!</p>
            <button class="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white border border-blue-500 rounded-lg text-sm font-medium hover:bg-blue-600 hover:border-blue-600 transition-colors duration-150" 
                    onclick="taskManager.showTaskForm()">
              Add New Task
            </button>
          </div>
        `;
        return;
      }
  
      // Generate HTML for all tasks
      const tasksHTML = tasks.map(task => this.generateTaskCard(task)).join('');
      this.taskListContainer.innerHTML = tasksHTML;
    }
  
    generateTaskCard(task) {
      const isOverdue = new Date(task.due_date) < new Date() && task.status !== 'completed';
      
      // Determine classes based on task properties
      const statusBorderClass = {
        'pending': 'border-l-gray-500',
        'completed': 'border-l-green-500',
        'overdue': 'border-l-red-500'
      }[task.status];

      const priorityBadgeClass = {
        'high': 'bg-red-100 text-red-800',
        'medium': 'bg-yellow-100 text-yellow-800',
        'low': 'bg-green-100 text-green-800'
      }[task.priority];

      const statusBadgeClass = {
        'pending': 'bg-gray-100 text-gray-800',
        'completed': 'bg-green-100 text-green-800',
        'overdue': 'bg-red-100 text-red-800'
      }[task.status];

      const completedOpacity = task.status === 'completed' ? 'opacity-75' : '';
      const titleClass = task.status === 'completed' ? 'line-through text-gray-500' : 'text-gray-900';
      const overdueBackground = isOverdue ? 'bg-gradient-to-br from-white to-red-50' : 'bg-white';
      const dueDateClass = isOverdue ? 'text-red-600 font-semibold' : 'text-gray-700';
      
      return `
        <div class="task-card ${completedOpacity} ${overdueBackground} border border-gray-200 ${statusBorderClass} border-l-4 rounded-xl p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-250 relative overflow-hidden" 
             data-task-id="${task.id}" 
             data-original-status="${task.status}">
          
          <!-- Task Header -->
          <div class="flex items-start gap-4 mb-4">
            <!-- Checkbox Container -->
            <div class="flex-shrink-0 mt-0.5">
              <input type="checkbox" 
                     class="task-complete-checkbox w-5 h-5 cursor-pointer accent-blue-500"
                     ${task.status === 'completed' ? 'checked' : ''} 
                     aria-label="Mark task as ${task.status === 'completed' ? 'incomplete' : 'complete'}" />
            </div>
            
            <!-- Title Container -->
            <div class="flex-1 min-w-0">
              <h3 class="text-lg font-semibold ${titleClass} mb-2 leading-tight break-words">
                ${this.escapeHtml(task.title)}
              </h3>
              <div class="flex flex-wrap gap-2">
                <span class="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide ${priorityBadgeClass}">
                  ${task.priority}
                </span>
                <span class="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide ${statusBadgeClass}" 
                      data-status-badge>
                  ${task.status}
                </span>
              </div>
            </div>
            
            <!-- Actions -->
            <div class="flex gap-1 flex-shrink-0">
              <button class="w-8 h-8 p-0 border-0 bg-transparent rounded-md flex items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors duration-150 text-xs text-gray-600 hover:text-gray-800" 
                      data-task-id="${task.id}" title="Edit task">
                Edit
              </button>
              <button class="w-8 h-8 p-0 border-0 bg-transparent rounded-md flex items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors duration-150 text-xs text-gray-600 hover:text-gray-800" 
                      data-task-id="${task.id}" title="Delete task">
                Del
              </button>
            </div>
          </div>
          
          <!-- Task Content -->
          <div class="ml-9">
            <p class="text-gray-600 leading-relaxed mb-4 break-words">
              ${this.escapeHtml(task.description)}
            </p>
            
            <!-- Task Meta -->
            <div class="flex flex-wrap gap-6 text-sm">
              <div class="flex items-center gap-1">
                <span class="text-gray-500 font-medium">Assigned to:</span>
                <span class="text-gray-700">${this.escapeHtml(task.assigned_to_name)}</span>
              </div>
              
              <div class="flex items-center gap-1">
                <span class="text-gray-500 font-medium">Due:</span>
                <span class="${dueDateClass}" title="${task.due_date}">
                  ${this.formatDate(task.due_date)}
                  ${isOverdue ? ' (Overdue)' : ''}
                </span>
              </div>
              
              ${task.completed_date ? `
                <div class="flex items-center gap-1">
                  <span class="text-gray-500 font-medium">Completed:</span>
                  <span class="text-gray-700">${this.formatDate(task.completed_date)}</span>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }
  
    async updateTaskStats() {
      if (!this.statsContainer) return;
  
      try {
        const allTasks = await this.api.getTasks();
        
        const stats = {
          total: allTasks.length,
          pending: allTasks.filter(t => t.status === 'pending').length,
          completed: allTasks.filter(t => t.status === 'completed').length,
          overdue: allTasks.filter(t => t.status === 'overdue').length
        };
  
        this.statsContainer.innerHTML = `
          <h3 class="text-base font-semibold text-gray-900 mb-4">Task Overview</h3>
          <div class="space-y-3">
            <div class="flex justify-between items-center py-2 border-b border-gray-100">
              <span class="text-sm text-gray-600">Total Tasks</span>
              <span class="text-xl font-bold text-gray-900">${stats.total}</span>
            </div>
            <div class="flex justify-between items-center py-2 border-b border-gray-100">
              <span class="text-sm text-gray-600">Pending</span>
              <span class="text-xl font-bold text-gray-900">${stats.pending}</span>
            </div>
            <div class="flex justify-between items-center py-2 border-b border-gray-100">
              <span class="text-sm text-gray-600">Completed</span>
              <span class="text-xl font-bold text-gray-900">${stats.completed}</span>
            </div>
            <div class="flex justify-between items-center py-2 ${stats.overdue > 0 ? 'bg-red-50 -mx-6 px-6 rounded-lg' : 'border-b border-gray-100'}">
              <span class="text-sm text-gray-600">Overdue</span>
              <span class="text-xl font-bold ${stats.overdue > 0 ? 'text-red-600' : 'text-gray-900'}">${stats.overdue}</span>
            </div>
          </div>
        `;
      } catch (error) {
        console.error('Failed to update stats:', error);
      }
    }
  
    setupPeriodicRefresh() {
      // Refresh every 5 minutes to catch overdue status changes
      setInterval(async () => {
        try {
          await this.loadTaskList();
        } catch (error) {
          console.error('Periodic refresh failed:', error);
        }
      }, 5 * 60 * 1000);
    }
  
    showTaskForm(taskId = null) {
      const modal = this.createTaskModal(taskId);
      document.body.appendChild(modal);
      modal.classList.add('show');
    }

    createTaskModal(taskId = null) {
      const isEdit = taskId !== null;
      const modal = document.createElement('div');
      modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 opacity-0 transition-opacity duration-200';
      modal.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 transform scale-95 transition-transform duration-200">
          <div class="p-6 border-b border-gray-200">
            <h2 class="text-lg font-semibold text-gray-900">${isEdit ? 'Edit Task' : 'Add New Task'}</h2>
          </div>
          <form id="task-form" class="p-6 space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input type="text" id="task-title" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea id="task-description" rows="3" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select id="task-priority" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="low">Low</option>
                  <option value="medium" selected>Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input type="date" id="task-due-date" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              </div>
            </div>
            <div class="flex gap-3 pt-4">
              <button type="submit" class="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                ${isEdit ? 'Update' : 'Create'} Task
              </button>
              <button type="button" onclick="this.closest('.fixed').remove()" class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                Cancel
              </button>
            </div>
          </form>
        </div>
      `;

      // Set up form submission
      modal.querySelector('#task-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleTaskSubmission(modal, isEdit, taskId);
      });

      // Animate in
      setTimeout(() => {
        modal.classList.remove('opacity-0');
        modal.classList.add('opacity-100');
        modal.querySelector('.bg-white').classList.remove('scale-95');
        modal.querySelector('.bg-white').classList.add('scale-100');
      }, 50);

      return modal;
    }

    async handleTaskSubmission(modal, isEdit, taskId) {
      const title = modal.querySelector('#task-title').value;
      const description = modal.querySelector('#task-description').value;
      const priority = modal.querySelector('#task-priority').value;
      const dueDate = modal.querySelector('#task-due-date').value;

      try {
        const taskData = {
          title,
          description,
          priority,
          due_date: new Date(dueDate).toISOString(),
          assigned_to: '1' // Default to first user
        };

        if (isEdit) {
          await this.api.updateTask(taskId, taskData);
          this.showSuccessMessage('Task updated successfully');
        } else {
          await this.api.createTask(taskData);
          this.showSuccessMessage('Task created successfully');
        }

        modal.remove();
        await this.loadTaskList();
      } catch (error) {
        this.showErrorMessage('Failed to save task');
        console.error('Task save error:', error);
      }
    }
  
    showLoading(show) {
      if (this.loadingIndicator) {
        this.loadingIndicator.style.display = show ? 'flex' : 'none';
      }
      
      // Show skeleton loading in task container
      if (show && this.taskListContainer) {
        this.taskListContainer.innerHTML = this.generateSkeletonLoader();
      }
    }
  
    generateSkeletonLoader() {
      return `
        <div class="flex flex-col gap-4">
          ${Array(3).fill(0).map(() => `
            <div class="bg-white border border-gray-200 rounded-xl p-6 shadow-sm animate-pulse">
              <div class="flex items-center gap-4 mb-4">
                <div class="w-5 h-5 bg-gray-200 rounded flex-shrink-0"></div>
                <div class="h-5 bg-gray-200 rounded flex-1"></div>
                <div class="w-16 h-5 bg-gray-200 rounded flex-shrink-0"></div>
              </div>
              <div class="ml-9 space-y-2">
                <div class="h-4 bg-gray-200 rounded"></div>
                <div class="h-4 bg-gray-200 rounded w-3/5"></div>
                <div class="flex gap-6 mt-4">
                  <div class="h-3 bg-gray-200 rounded w-24"></div>
                  <div class="h-3 bg-gray-200 rounded w-20"></div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
  
    showSuccessMessage(message) {
      this.showNotification(message, 'success');
    }
  
    showErrorMessage(message) {
      this.showNotification(message, 'error');
    }
  
    showNotification(message, type = 'info') {
      const iconMap = {
        'success': '✓',
        'error': '✕', 
        'info': 'i'
      };
      const colorMap = {
        'success': 'border-l-green-500',
        'error': 'border-l-red-500',
        'info': 'border-l-blue-500'
      };
      const bgColorMap = {
        'success': 'bg-green-50',
        'error': 'bg-red-50',
        'info': 'bg-blue-50'
      };
      
      const notification = document.createElement('div');
      notification.className = `fixed top-5 right-5 min-w-80 max-w-md bg-white rounded-xl shadow-lg z-50 border-l-4 ${colorMap[type]} transform translate-x-full transition-transform duration-300 ease-in-out`;
      
      notification.innerHTML = `
        <div class="flex items-center gap-4 p-4">
          <div class="w-6 h-6 flex items-center justify-center rounded-full ${bgColorMap[type]} text-sm font-bold flex-shrink-0">
            ${iconMap[type]}
          </div>
          <span class="flex-1 text-sm text-gray-700">${this.escapeHtml(message)}</span>
          <button class="w-6 h-6 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors duration-150 text-sm leading-none" 
                  onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
      `;
  
      document.body.appendChild(notification);
  
      // Trigger animation
      setTimeout(() => {
        notification.classList.remove('translate-x-full');
        notification.classList.add('translate-x-0');
      }, 100);
  
      // Auto-remove after 5 seconds
      setTimeout(() => {
        if (notification.parentElement) {
          notification.classList.add('translate-x-full');
          setTimeout(() => notification.remove(), 300);
        }
      }, 5000);
    }
  
    formatDate(dateString) {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = date - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
      if (diffDays === 0) return 'Today';
      if (diffDays === 1) return 'Tomorrow';
      if (diffDays === -1) return 'Yesterday';
      if (diffDays > 1) return `In ${diffDays} days`;
      if (diffDays < -1) return `${Math.abs(diffDays)} days ago`;
  
      return date.toLocaleDateString();
    }
  
    escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
  }