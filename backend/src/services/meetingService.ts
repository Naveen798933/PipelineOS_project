import { MeetingRepository } from '../repositories/meetingRepository';
import { IMeeting } from '../models/Meeting';
import { AppError } from '../middlewares/errorHandler';
import { ITokenPayload } from '../utils/token';
import { logActivity } from './activityService';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';
import { refId, pageSize } from '../utils/records';

const meetingRepository = new MeetingRepository();

export class MeetingService {
  async getMeetings(user: ITokenPayload, query: any) {
    const filter: any = {};

    if (user.role === 'Sales Executive') {
      filter.participants = { $in: [new Types.ObjectId(user.id)] };
    } else if (query.participant) {
      filter.participants = { $in: [new Types.ObjectId(query.participant)] };
    }

    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = pageSize(query.limit, 100);
    const skip = (page - 1) * limit;

    const { meetings, total } = await meetingRepository.findAndCount(filter, skip, limit);

    return {
      meetings,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getMeeting(user: ITokenPayload, id: string) {
    const meeting = await meetingRepository.findById(id);
    if (!meeting) {
      throw new AppError('Meeting not found', 404);
    }

    if (
      user.role === 'Sales Executive' &&
      !meeting.participants.some((p) => refId(p) === user.id)
    ) {
      throw new AppError('Forbidden. You do not own this resource.', 403);
    }

    return meeting;
  }

  async createMeeting(user: ITokenPayload, data: Partial<IMeeting>) {
    if (user.role === 'Sales Executive' && !data.participants?.some(p => refId(p) === user.id)) {
      data = { ...data, participants: [...(data.participants || []), new Types.ObjectId(user.id)] };
    }
    const meeting = await meetingRepository.create(data);

    // Notify other participants
    for (const participantId of meeting.participants) {
      if (participantId.toString() !== user.id) {
        await createNotification(
          participantId,
          'MEETING_REMINDER',
          `You have been invited to a meeting: "${meeting.title}" on ${meeting.datetime.toLocaleString()}`
        );
      }
    }

    await logActivity(
      user.id,
      'CREATE',
      'Meeting',
      meeting._id,
      `Meeting "${meeting.title}" was scheduled`
    );

    return meeting;
  }

  async updateMeeting(user: ITokenPayload, id: string, updateData: Partial<IMeeting>) {
    const meeting = await this.getMeeting(user, id);
    if (user.role === 'Sales Executive' && updateData.participants && !updateData.participants.some(p => refId(p) === user.id)) throw new AppError('You must remain a meeting participant', 403);
    const updated = await meetingRepository.update(id, updateData);
    if (!updated) {
      throw new AppError('Meeting not found', 404);
    }

    await logActivity(
      user.id,
      'UPDATE',
      'Meeting',
      updated._id,
      `Meeting "${updated.title}" was updated`
    );

    return updated;
  }

  async deleteMeeting(user: ITokenPayload, id: string) {
    const meeting = await this.getMeeting(user, id);
    await meetingRepository.delete(id);

    await logActivity(
      user.id,
      'DELETE',
      'Meeting',
      meeting._id,
      `Meeting "${meeting.title}" was deleted`
    );

    return { message: 'Meeting deleted successfully' };
  }
}
