import { Lead, ILead, INote } from '../models/Lead';
import { FilterQuery, UpdateQuery } from 'mongoose';

export class LeadRepository {
  async findAndCount(
    filter: FilterQuery<ILead>,
    skip: number,
    limit: number,
    sort: any = { createdAt: -1 }
  ): Promise<{ leads: ILead[]; total: number }> {
    const total = await Lead.countDocuments(filter);
    const leads = await Lead.find(filter)
      .populate('assignedTo', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit);
    return { leads, total };
  }

  async findById(id: string): Promise<ILead | null> {
    return Lead.findById(id).populate('assignedTo', 'name email role');
  }

  async create(data: Partial<ILead>): Promise<ILead> {
    return Lead.create(data);
  }

  async update(id: string, updateData: UpdateQuery<ILead>): Promise<ILead | null> {
    return Lead.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).populate('assignedTo', 'name email role');
  }

  async delete(id: string): Promise<ILead | null> {
    return Lead.findByIdAndDelete(id);
  }

  async addNote(id: string, note: Partial<INote>): Promise<ILead | null> {
    return Lead.findByIdAndUpdate(
      id,
      { $push: { notes: note } },
      { new: true, runValidators: true }
    ).populate('assignedTo', 'name email role');
  }
}
