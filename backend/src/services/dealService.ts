import { DealRepository } from '../repositories/dealRepository';
import { CustomerRepository } from '../repositories/customerRepository';
import { IDeal } from '../models/Deal';
import { AppError } from '../middlewares/errorHandler';
import { ITokenPayload } from '../utils/token';
import { logActivity } from './activityService';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';
import { refId, pageSize } from '../utils/records';
import { UserRepository } from '../repositories/userRepository';

const dealRepository = new DealRepository();
const customerRepository = new CustomerRepository();
const userRepository = new UserRepository();

export class DealService {
  private buildQueryFilter(user: ITokenPayload, query: any) {
    const filter: any = {};

    if (user.role === 'Sales Executive') {
      filter.assignedTo = new Types.ObjectId(user.id);
    }

    if (query.stage) {
      filter.stage = query.stage;
    }
    if (query.customer) {
      filter.customer = new Types.ObjectId(query.customer);
    }
    if (query.search) {
      filter.$text = { $search: query.search };
    }

    return filter;
  }

  async getDeals(user: ITokenPayload, query: any) {
    const filter = this.buildQueryFilter(user, query);
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = pageSize(query.limit, 100); // Higher limit to fetch pipeline
    const skip = (page - 1) * limit;

    const { deals, total } = await dealRepository.findAndCount(filter, skip, limit);

    return {
      deals,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getDeal(user: ITokenPayload, id: string) {
    const deal = await dealRepository.findById(id);
    if (!deal) {
      throw new AppError('Deal not found', 404);
    }

    if (user.role === 'Sales Executive' && refId(deal.assignedTo) !== user.id) {
      throw new AppError('Forbidden. You do not own this resource.', 403);
    }

    return deal;
  }

  async createDeal(user: ITokenPayload, data: Partial<IDeal>) {
    if (user.role === 'Sales Executive') data = { ...data, assignedTo: new Types.ObjectId(user.id) };
    // Check if customer exists
    const customer = await customerRepository.findById(data.customer!.toString());
    if (!customer) {
      throw new AppError('Linked Customer not found', 400);
    }

    if (user.role === 'Sales Executive' && refId(customer.assignedTo) !== user.id) throw new AppError('Forbidden linked customer', 403);
    const deal = await dealRepository.create(data);

    // Update customer timeline
    const currentUserRecord = await userRepository.findById(user.id);
    const actorName = currentUserRecord?.name || 'System';

    await customerRepository.addActivity(data.customer!.toString(), {
      action: `Deal "${deal.title}" Created (Value: $${deal.value})`,
      timestamp: new Date(),
      actorId: new Types.ObjectId(user.id),
      actorName,
    });

    await logActivity(
      user.id,
      'CREATE',
      'Deal',
      deal._id,
      `Deal ${deal.title} was created`
    );

    return deal;
  }

  async updateDeal(user: ITokenPayload, id: string, updateData: Partial<IDeal>) {
    if (user.role === 'Sales Executive' && updateData.assignedTo && refId(updateData.assignedTo) !== user.id) throw new AppError('You cannot reassign this resource', 403);
    const currentDeal = await this.getDeal(user, id);
    if (updateData.customer) {
      const customer = await customerRepository.findById(refId(updateData.customer));
      if (!customer) throw new AppError('Linked Customer not found', 400);
      if (user.role === 'Sales Executive' && refId(customer.assignedTo) !== user.id) throw new AppError('Forbidden linked customer', 403);
    }
    const oldStage = currentDeal.stage;

    const updatedDeal = await dealRepository.update(id, updateData);
    if (!updatedDeal) {
      throw new AppError('Deal not found', 404);
    }

    const currentUserRecord = await userRepository.findById(user.id);
    const actorName = currentUserRecord?.name || 'System';

    // If stage changed, create logs and trigger notifications if Deal is WON
    if (updateData.stage && updateData.stage !== oldStage) {
      // Add timeline activity to Customer
      if (updatedDeal.customer) await customerRepository.addActivity(refId(updatedDeal.customer), {
        action: `Deal "${updatedDeal.title}" stage changed from ${oldStage} to ${updateData.stage}`,
        timestamp: new Date(),
        actorId: new Types.ObjectId(user.id),
        actorName,
      });

      await logActivity(
        user.id,
        'STAGE_CHANGE',
        'Deal',
        updatedDeal._id,
        `Deal "${updatedDeal.title}" moved stage: ${oldStage} -> ${updateData.stage}`
      );

      // Check if won
      if (updateData.stage === 'Won') {
        if (updatedDeal.assignedTo) {
          await createNotification(
            refId(updatedDeal.assignedTo),
            'DEAL_WON',
            `Congratulations! Deal "${updatedDeal.title}" has been closed as WON!`
          );
        }
      }
    } else {
      await logActivity(
        user.id,
        'UPDATE',
        'Deal',
        updatedDeal._id,
        `Deal "${updatedDeal.title}" details updated`
      );
    }

    return updatedDeal;
  }

  async deleteDeal(user: ITokenPayload, id: string) {
    const deal = await this.getDeal(user, id);
    await dealRepository.delete(id);

    const currentUserRecord = await userRepository.findById(user.id);
    const actorName = currentUserRecord?.name || 'System';

    if (deal.customer) await customerRepository.addActivity(refId(deal.customer), {
      action: `Deal "${deal.title}" deleted`,
      timestamp: new Date(),
      actorId: new Types.ObjectId(user.id),
      actorName,
    });

    await logActivity(
      user.id,
      'DELETE',
      'Deal',
      deal._id,
      `Deal ${deal.title} was deleted`
    );

    return { message: 'Deal deleted successfully' };
  }
}
