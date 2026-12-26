import { Deal, IDeal } from '../models/Deal';
import { FilterQuery, UpdateQuery } from 'mongoose';

export class DealRepository {
  async findAndCount(
    filter: FilterQuery<IDeal>,
    skip: number,
    limit: number,
    sort: any = { createdAt: -1 }
  ): Promise<{ deals: IDeal[]; total: number }> {
    const total = await Deal.countDocuments(filter);
    const deals = await Deal.find(filter)
      .populate('customer', 'company contacts')
      .populate('assignedTo', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit);
    return { deals, total };
  }

  async findById(id: string): Promise<IDeal | null> {
    return Deal.findById(id)
      .populate('customer', 'company contacts')
      .populate('assignedTo', 'name email role');
  }

  async create(data: Partial<IDeal>): Promise<IDeal> {
    return Deal.create(data);
  }

  async update(id: string, updateData: UpdateQuery<IDeal>): Promise<IDeal | null> {
    return Deal.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
      .populate('customer', 'company contacts')
      .populate('assignedTo', 'name email role');
  }

  async delete(id: string): Promise<IDeal | null> {
    return Deal.findByIdAndDelete(id);
  }
}
