
  import {TaskListManager} from './management.js';
  
  let taskManager;
  document.addEventListener('DOMContentLoaded', () => {
    taskManager = new TaskListManager();
  });
  
  window.taskManager = taskManager;