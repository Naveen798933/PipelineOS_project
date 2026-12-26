import { Task, ITask } from '../models/Task';
import { FilterQuery, UpdateQuery } from 'mongoose';

export class TaskRepository {
  async findAndCount(
    filter: FilterQuery<ITask>,
    skip: number,
    limit: number,
    sort: any = { dueDate: 1 }
  ): Promise<{ tasks: ITask[]; total: number }> {
    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit);
    return { tasks, total };
  }

  async findById(id: string): Promise<ITask | null> {
    return Task.findById(id).populate('assignedTo', 'name email role');
  }

  async create(data: Partial<ITask>): Promise<ITask> {
    return Task.create(data);
  }

  async update(id: string, updateData: UpdateQuery<ITask>): Promise<ITask | null> {
    return Task.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).populate('assignedTo', 'name email role');
  }

  async delete(id: string): Promise<ITask | null> {
    return Task.findByIdAndDelete(id);
  }
}
