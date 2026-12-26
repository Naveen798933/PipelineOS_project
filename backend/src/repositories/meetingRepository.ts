import { Meeting, IMeeting } from '../models/Meeting';
import { FilterQuery, UpdateQuery } from 'mongoose';

export class MeetingRepository {
  async findAndCount(
    filter: FilterQuery<IMeeting>,
    skip: number,
    limit: number,
    sort: any = { datetime: 1 }
  ): Promise<{ meetings: IMeeting[]; total: number }> {
    const total = await Meeting.countDocuments(filter);
    const meetings = await Meeting.find(filter)
      .populate('participants', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit);
    return { meetings, total };
  }

  async findById(id: string): Promise<IMeeting | null> {
    return Meeting.findById(id).populate('participants', 'name email role');
  }

  async create(data: Partial<IMeeting>): Promise<IMeeting> {
    return Meeting.create(data);
  }

  async update(id: string, updateData: UpdateQuery<IMeeting>): Promise<IMeeting | null> {
    return Meeting.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).populate('participants', 'name email role');
  }

  async delete(id: string): Promise<IMeeting | null> {
    return Meeting.findByIdAndDelete(id);
  }
}
