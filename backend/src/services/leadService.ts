import { LeadRepository } from '../repositories/leadRepository';
import { ILead, INote } from '../models/Lead';
import { AppError } from '../middlewares/errorHandler';
import { ITokenPayload } from '../utils/token';
import { logActivity } from './activityService';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';

const leadRepository = new LeadRepository();

export class LeadService {
  private buildQueryFilter(user: ITokenPayload, query: any) {
    const filter: any = {};

    // Scope control: Sales Executive can only view their own assigned leads
    if (user.role === 'Sales Executive') {
      filter.assignedTo = new Types.ObjectId(user.id);
    }

    if (query.status) {
      filter.status = query.status;
    }
    if (query.priority) {
      filter.priority = query.priority;
    }
    if (query.source) {
      filter.source = query.source;
    }
    if (query.search) {
      filter.$text = { $search: query.search };
    }

    return filter;
  }

  async getLeads(user: ITokenPayload, query: any) {
    const filter = this.buildQueryFilter(user, query);
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = Math.max(1, parseInt(query.limit) || 10);
    const skip = (page - 1) * limit;

    const { leads, total } = await leadRepository.findAndCount(filter, skip, limit);

    return {
      leads,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getLead(user: ITokenPayload, id: string) {
    const lead = await leadRepository.findById(id);
    if (!lead) {
      throw new AppError('Lead not found', 404);
    }

    // Role verification
    if (user.role === 'Sales Executive' && lead.assignedTo?.toString() !== user.id) {
      throw new AppError('Forbidden. You do not own this resource.', 403);
    }

    return lead;
  }

  async createLead(user: ITokenPayload, data: Partial<ILead>) {
    const lead = await leadRepository.create(data);

    if (lead.assignedTo) {
      await createNotification(
        lead.assignedTo,
        'LEAD_ASSIGNED',
        `Lead ${lead.name} from ${lead.company} has been assigned to you.`
      );
    }

    await logActivity(
      user.id,
      'CREATE',
      'Lead',
      lead._id,
      `Lead ${lead.name} for ${lead.company} was created`
    );

    return lead;
  }

  async updateLead(user: ITokenPayload, id: string, updateData: Partial<ILead>) {
    const currentLead = await this.getLead(user, id);

    const oldAssigned = currentLead.assignedTo?.toString();
    const updatedLead = await leadRepository.update(id, updateData);

    if (!updatedLead) {
      throw new AppError('Lead not found', 404);
    }

    const newAssigned = updatedLead.assignedTo?.toString();
    if (newAssigned && newAssigned !== oldAssigned) {
      await createNotification(
        updatedLead.assignedTo!,
        'LEAD_ASSIGNED',
        `Lead ${updatedLead.name} has been assigned to you.`
      );
    }

    await logActivity(
      user.id,
      'UPDATE',
      'Lead',
      updatedLead._id,
      `Lead ${updatedLead.name} was updated`
    );

    return updatedLead;
  }

  async deleteLead(user: ITokenPayload, id: string) {
    const lead = await this.getLead(user, id);
    await leadRepository.delete(id);

    await logActivity(
      user.id,
      'DELETE',
      'Lead',
      lead._id,
      `Lead ${lead.name} was deleted`
    );

    return { message: 'Lead deleted successfully' };
  }

  async addNote(user: ITokenPayload, id: string, noteBody: string) {
    const lead = await this.getLead(user, id);

    const note: Partial<INote> = {
      body: noteBody,
      createdBy: new Types.ObjectId(user.id),
      createdAt: new Date(),
    };

    const updatedLead = await leadRepository.addNote(id, note);

    await logActivity(
      user.id,
      'UPDATE',
      'Lead',
      lead._id,
      `Added a note to Lead ${lead.name}`
    );

    return updatedLead;
  }
}
