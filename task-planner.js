class TaskPlanner {
    constructor() {
        this.tasks = [];
        this.filteredTasks = [];
        this.currentFilter = { status: 'all', priority: 'all', search: '' };
        this.editingTaskId = null;

        this.init();
    }

    init() {
        this.loadTasks();

        // Если задач нет, создаем демо-данные
        if (this.tasks.length === 0) {
            this.createDemoTasks();
        }

        this.bindEvents();
        this.updateUI();
    }

    bindEvents() {
        // Modal events
        const taskForm = document.getElementById('taskForm');
        if (taskForm) {
            taskForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveTask();
            });
        }

        // Close modal on outside click
        const modal = document.getElementById('taskModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideModal();
                }
            });
        }

        // Drag and drop functionality
        this.initDragAndDrop();
    }

    initDragAndDrop() {
        const taskCards = document.querySelectorAll('.task-card');
        const columns = document.querySelectorAll('.task-column');

        taskCards.forEach(card => {
            card.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', card.dataset.taskId);
                card.classList.add('dragging');
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
            });
        });

        columns.forEach(column => {
            column.addEventListener('dragover', (e) => {
                e.preventDefault();
                const afterElement = this.getDragAfterElement(column, e.clientY);
                const draggable = document.querySelector('.dragging');

                if (afterElement == null) {
                    column.querySelector('.tasks-list').appendChild(draggable);
                } else {
                    column.querySelector('.tasks-list').insertBefore(draggable, afterElement);
                }
            });

            column.addEventListener('drop', (e) => {
                e.preventDefault();
                const taskId = e.dataTransfer.getData('text/plain');
                const newStatus = column.dataset.status;

                this.updateTaskStatus(taskId, newStatus);
            });
        });
    }

    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];

        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;

            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    // Task Management
    addTask(taskData) {
        const task = {
            id: Date.now().toString(),
            title: taskData.title,
            description: taskData.description || '',
            priority: taskData.priority || 'medium',
            status: 'pending',
            dueDate: taskData.dueDate || null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.tasks.push(task);
        this.saveTasks();
        this.updateUI();
        this.showToast('Задача добавлена!', 'success');
    }

    updateTask(taskId, taskData) {
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        if (taskIndex === -1) return;

        this.tasks[taskIndex] = {
            ...this.tasks[taskIndex],
            ...taskData,
            updatedAt: new Date().toISOString()
        };

        this.saveTasks();
        this.updateUI();
        this.showToast('Задача обновлена!', 'success');
    }

    updateTaskStatus(taskId, newStatus) {
        this.updateTask(taskId, { status: newStatus });
    }

    deleteTask(taskId) {
        this.tasks = this.tasks.filter(task => task.id !== taskId);
        this.saveTasks();
        this.updateUI();
        this.showToast('Задача удалена!', 'success');
    }

    // UI Management
    showAddTaskModal() {
        this.editingTaskId = null;
        document.getElementById('modalTitle').textContent = 'Добавить задачу';
        document.getElementById('taskForm').reset();
        document.getElementById('taskModal').style.display = 'block';
    }

    showEditTaskModal(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        this.editingTaskId = taskId;
        document.getElementById('modalTitle').textContent = 'Редактировать задачу';

        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskDueDate').value = task.dueDate || '';

        document.getElementById('taskModal').style.display = 'block';
    }

    hideModal() {
        document.getElementById('taskModal').style.display = 'none';
        this.editingTaskId = null;
    }

    saveTask() {
        const taskData = {
            title: document.getElementById('taskTitle').value.trim(),
            description: document.getElementById('taskDescription').value.trim(),
            priority: document.getElementById('taskPriority').value,
            dueDate: document.getElementById('taskDueDate').value || null
        };

        if (!taskData.title) {
            this.showToast('Введите название задачи!', 'error');
            return;
        }

        if (this.editingTaskId) {
            this.updateTask(this.editingTaskId, taskData);
        } else {
            this.addTask(taskData);
        }

        this.hideModal();
    }

    createTaskElement(task) {
        const taskElement = document.createElement('div');
        taskElement.className = 'task-card';
        taskElement.dataset.taskId = task.id;
        taskElement.draggable = true;

        const dueDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString('ru-RU') : 'Без срока';
        const createdDate = new Date(task.createdAt).toLocaleDateString('ru-RU');

        taskElement.innerHTML = `
            <div class="task-header">
                <h4 class="task-title">${this.escapeHtml(task.title)}</h4>
                <span class="task-priority priority-${task.priority}">${this.getPriorityText(task.priority)}</span>
            </div>
            ${task.description ? `<p class="task-description">${this.escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                <span class="task-date">📅 ${dueDate}</span>
                <span class="task-date">➕ ${createdDate}</span>
            </div>
            <div class="task-actions">
                <button class="task-btn btn-edit" onclick="taskPlanner.showEditTaskModal('${task.id}')">✏️</button>
                <button class="task-btn btn-delete" onclick="taskPlanner.deleteTask('${task.id}')">🗑️</button>
                <button class="task-btn btn-move" onclick="taskPlanner.moveToNextStatus('${task.id}')">→</button>
            </div>
        `;

        return taskElement;
    }

    moveToNextStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const statusOrder = ['pending', 'in-progress', 'completed'];
        const currentIndex = statusOrder.indexOf(task.status);
        const nextIndex = (currentIndex + 1) % statusOrder.length;

        this.updateTaskStatus(taskId, statusOrder[nextIndex]);
    }

    // Filtering and Search
    filterTasks(searchTerm) {
        this.currentFilter.search = searchTerm.toLowerCase();
        this.applyFilters();
    }

    filterByStatus(status) {
        this.currentFilter.status = status;
        this.applyFilters();
    }

    filterByPriority(priority) {
        this.currentFilter.priority = priority;
        this.applyFilters();
    }

    applyFilters() {
        this.filteredTasks = this.tasks.filter(task => {
            const matchesSearch = !this.currentFilter.search ||
                task.title.toLowerCase().includes(this.currentFilter.search) ||
                task.description.toLowerCase().includes(this.currentFilter.search);

            const matchesStatus = this.currentFilter.status === 'all' ||
                task.status === this.currentFilter.status;

            const matchesPriority = this.currentFilter.priority === 'all' ||
                task.priority === this.currentFilter.priority;

            return matchesSearch && matchesStatus && matchesPriority;
        });

        this.updateUI();
    }

    // Data Persistence
    saveTasks() {
        localStorage.setItem('taskPlanner_tasks', JSON.stringify(this.tasks));
    }

    loadTasks() {
        try {
            const savedTasks = localStorage.getItem('taskPlanner_tasks');
            if (savedTasks) {
                this.tasks = JSON.parse(savedTasks);
            }
        } catch (error) {
            console.error('Error loading tasks:', error);
            this.tasks = [];
        }
    }

    // UI Updates
    updateUI() {
        this.updateStats();
        this.updateTaskLists();
    }

    updateStats() {
        const total = this.tasks.length;
        const pending = this.tasks.filter(t => t.status === 'pending').length;
        const inProgress = this.tasks.filter(t => t.status === 'in-progress').length;
        const completed = this.tasks.filter(t => t.status === 'completed').length;

        document.getElementById('totalTasks').textContent = total;
        document.getElementById('pendingTasks').textContent = pending;
        document.getElementById('inProgressTasks').textContent = inProgress;
        document.getElementById('completedTasks').textContent = completed;
    }

    updateTaskLists() {
        const lists = {
            pending: document.getElementById('pendingTasksList'),
            'in-progress': document.getElementById('inProgressTasksList'),
            completed: document.getElementById('completedTasksList')
        };

        const counts = {
            pending: document.getElementById('pendingCount'),
            'in-progress': document.getElementById('inProgressCount'),
            completed: document.getElementById('completedCount')
        };

        // Clear all lists
        Object.values(lists).forEach(list => {
            list.innerHTML = '';
        });

        // Display tasks (filtered or all)
        const tasksToShow = this.filteredTasks.length > 0 ? this.filteredTasks : this.tasks;

        tasksToShow.forEach(task => {
            const taskElement = this.createTaskElement(task);
            lists[task.status].appendChild(taskElement);
        });

        // Add empty state messages
        Object.keys(lists).forEach(status => {
            if (lists[status].children.length === 0) {
                const emptyMessage = document.createElement('div');
                emptyMessage.className = 'empty-column';
                emptyMessage.textContent = this.getEmptyMessage(status);
                lists[status].appendChild(emptyMessage);
            }

            // Update counts
            const count = lists[status].querySelectorAll('.task-card').length;
            counts[status].textContent = count;
        });
    }

    // Utility Methods
    getPriorityText(priority) {
        const texts = {
            high: 'Высокий',
            medium: 'Средний',
            low: 'Низкий'
        };
        return texts[priority] || priority;
    }

    getEmptyMessage(status) {
        const messages = {
            pending: 'Нет задач в ожидании',
            'in-progress': 'Нет задач в работе',
            completed: 'Нет выполненных задач'
        };
        return messages[status] || 'Нет задач';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    createDemoTasks() {
        const demoTasks = [
            {
                id: 'demo-1',
                title: 'Изучить JavaScript ES6+',
                description: 'Освоить современные возможности JavaScript: стрелочные функции, async/await, destructuring, spread оператор',
                priority: 'high',
                status: 'in-progress',
                dueDate: '2024-02-01',
                createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: 'demo-2',
                title: 'Создать планировщик задач',
                description: 'Разработать веб-приложение для управления задачами с drag & drop функциональностью',
                priority: 'high',
                status: 'completed',
                dueDate: '2024-01-20',
                createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 'demo-3',
                title: 'Настроить GitHub Pages',
                description: 'Развернуть приложение на GitHub Pages для публичного доступа',
                priority: 'medium',
                status: 'completed',
                dueDate: '2024-01-15',
                createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 'demo-4',
                title: 'Добавить фильтры и поиск',
                description: 'Реализовать поиск по названию и описанию, фильтры по статусу и приоритету',
                priority: 'medium',
                status: 'pending',
                dueDate: '2024-01-25',
                createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 'demo-5',
                title: 'Тестирование приложения',
                description: 'Проверить работу всех функций на разных устройствах и браузерах',
                priority: 'low',
                status: 'pending',
                dueDate: '2024-01-30',
                createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: 'demo-6',
                title: 'Оптимизировать производительность',
                description: 'Улучшить скорость загрузки и отзывчивость интерфейса',
                priority: 'low',
                status: 'pending',
                dueDate: '2024-02-05',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];

        this.tasks = demoTasks;
        this.saveTasks();
    }
}

// Initialize the app
const taskPlanner = new TaskPlanner();
