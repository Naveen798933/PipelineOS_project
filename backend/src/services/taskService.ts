import { TaskRepository } from '../repositories/taskRepository';
import { ITask } from '../models/Task';
import { AppError } from '../middlewares/errorHandler';
import { ITokenPayload } from '../utils/token';
import { logActivity } from './activityService';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';
import { refId, pageSize } from '../utils/records';

const taskRepository = new TaskRepository();

export class TaskService {
  async getTasks(user: ITokenPayload, query: any) {
    const filter: any = {};

    if (user.role === 'Sales Executive') {
      filter.assignedTo = new Types.ObjectId(user.id);
    } else if (query.assignedTo) {
      filter.assignedTo = new Types.ObjectId(query.assignedTo);
    }

    if (query.status) {
      filter.status = query.status;
    }
    if (query.priority) {
      filter.priority = query.priority;
    }

    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = pageSize(query.limit, 100);
    const skip = (page - 1) * limit;

    const { tasks, total } = await taskRepository.findAndCount(filter, skip, limit);

    return {
      tasks,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getTask(user: ITokenPayload, id: string) {
    const task = await taskRepository.findById(id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (user.role === 'Sales Executive' && refId(task.assignedTo) !== user.id) {
      throw new AppError('Forbidden. You do not own this resource.', 403);
    }

    return task;
  }

  async createTask(user: ITokenPayload, data: Partial<ITask>) {
    if (user.role === 'Sales Executive') data = { ...data, assignedTo: new Types.ObjectId(user.id) };
    const task = await taskRepository.create(data);

    await createNotification(
      task.assignedTo,
      'TASK_DUE',
      `You have been assigned a new task: "${task.title}" (Due: ${task.dueDate.toLocaleDateString()})`
    );

    await logActivity(
      user.id,
      'CREATE',
      'Task',
      task._id,
      `Task "${task.title}" was created`
    );

    return task;
  }

  async updateTask(user: ITokenPayload, id: string, updateData: Partial<ITask>) {
    if (user.role === 'Sales Executive' && updateData.assignedTo && refId(updateData.assignedTo) !== user.id) throw new AppError('You cannot reassign this resource', 403);
    const task = await this.getTask(user, id);
    const updatedTask = await taskRepository.update(id, updateData);
    if (!updatedTask) {
      throw new AppError('Task not found', 404);
    }

    await logActivity(
      user.id,
      'UPDATE',
      'Task',
      updatedTask._id,
      `Task "${updatedTask.title}" was updated`
    );

    return updatedTask;
  }

  async deleteTask(user: ITokenPayload, id: string) {
    const task = await this.getTask(user, id);
    await taskRepository.delete(id);

    await logActivity(
      user.id,
      'DELETE',
      'Task',
      task._id,
      `Task "${task.title}" was deleted`
    );

    return { message: 'Task deleted successfully' };
  }
}
