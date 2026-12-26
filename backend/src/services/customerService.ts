import { CustomerRepository } from '../repositories/customerRepository';
import { ICustomer } from '../models/Customer';
import { AppError } from '../middlewares/errorHandler';
import { ITokenPayload } from '../utils/token';
import { logActivity } from './activityService';
import { Types } from 'mongoose';
import { refId, pageSize } from '../utils/records';
import { UserRepository } from '../repositories/userRepository';

const customerRepository = new CustomerRepository();
const userRepository = new UserRepository();

export class CustomerService {
  private buildQueryFilter(user: ITokenPayload, query: any) {
    const filter: any = {};

    if (user.role === 'Sales Executive') {
      filter.assignedTo = new Types.ObjectId(user.id);
    }

    if (query.industry) {
      filter.industry = query.industry;
    }
    if (query.search) {
      filter.$text = { $search: query.search };
    }

    return filter;
  }

  async getCustomers(user: ITokenPayload, query: any) {
    const filter = this.buildQueryFilter(user, query);
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = pageSize(query.limit, 10);
    const skip = (page - 1) * limit;

    const { customers, total } = await customerRepository.findAndCount(filter, skip, limit);

    return {
      customers,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getCustomer(user: ITokenPayload, id: string) {
    const customer = await customerRepository.findById(id);
    if (!customer) {
      throw new AppError('Customer not found', 404);
    }

    if (user.role === 'Sales Executive' && refId(customer.assignedTo) !== user.id) {
      throw new AppError('Forbidden. You do not own this resource.', 403);
    }

    return customer;
  }

  async createCustomer(user: ITokenPayload, data: Partial<ICustomer>) {
    if (user.role === 'Sales Executive') data = { ...data, assignedTo: new Types.ObjectId(user.id) };
    const existing = await customerRepository.findAndCount({ company: data.company }, 0, 1);
    if (existing.total > 0) {
      throw new AppError('Customer with this company name already exists', 400);
    }

    const currentUserRecord = await userRepository.findById(user.id);
    const actorName = currentUserRecord?.name || 'System';

    const customer = await customerRepository.create({
      ...data,
      activityTimeline: [
        {
          action: 'Customer Account Created',
          timestamp: new Date(),
          actorId: new Types.ObjectId(user.id),
          actorName,
        },
      ],
    });

    await logActivity(
      user.id,
      'CREATE',
      'Customer',
      customer._id,
      `Customer company ${customer.company} was created`
    );

    return customer;
  }

  async updateCustomer(user: ITokenPayload, id: string, updateData: Partial<ICustomer>) {
    if (user.role === 'Sales Executive' && updateData.assignedTo && refId(updateData.assignedTo) !== user.id) throw new AppError('You cannot reassign this resource', 403);
    const customer = await this.getCustomer(user, id);

    const currentUserRecord = await userRepository.findById(user.id);
    const actorName = currentUserRecord?.name || 'System';

    // Record in local customer timeline
    const activity = {
      action: 'Account Details Updated',
      timestamp: new Date(),
      actorId: new Types.ObjectId(user.id),
      actorName,
    };

    const updatedCustomer = await customerRepository.update(id, {
      ...updateData,
      $push: { activityTimeline: activity },
    });

    if (!updatedCustomer) {
      throw new AppError('Customer not found', 404);
    }

    await logActivity(
      user.id,
      'UPDATE',
      'Customer',
      updatedCustomer._id,
      `Customer ${updatedCustomer.company} details updated`
    );

    return updatedCustomer;
  }

  async deleteCustomer(user: ITokenPayload, id: string) {
    const customer = await this.getCustomer(user, id);
    await customerRepository.delete(id);

    await logActivity(
      user.id,
      'DELETE',
      'Customer',
      customer._id,
      `Customer ${customer.company} was deleted`
    );

    return { message: 'Customer deleted successfully' };
  }
}
