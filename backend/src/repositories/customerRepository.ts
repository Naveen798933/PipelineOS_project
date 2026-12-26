import { Customer, ICustomer, ICustomerActivity } from '../models/Customer';
import { FilterQuery, UpdateQuery } from 'mongoose';

export class CustomerRepository {
  async findAndCount(
    filter: FilterQuery<ICustomer>,
    skip: number,
    limit: number,
    sort: any = { createdAt: -1 }
  ): Promise<{ customers: ICustomer[]; total: number }> {
    const total = await Customer.countDocuments(filter);
    const customers = await Customer.find(filter)
      .populate('assignedTo', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit);
    return { customers, total };
  }

  async findById(id: string): Promise<ICustomer | null> {
    return Customer.findById(id).populate('assignedTo', 'name email role');
  }

  async create(data: Partial<ICustomer>): Promise<ICustomer> {
    return Customer.create(data);
  }

  async update(id: string, updateData: UpdateQuery<ICustomer>): Promise<ICustomer | null> {
    return Customer.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).populate('assignedTo', 'name email role');
  }

  async delete(id: string): Promise<ICustomer | null> {
    return Customer.findByIdAndDelete(id);
  }

  async addActivity(id: string, activity: ICustomerActivity): Promise<ICustomer | null> {
    return Customer.findByIdAndUpdate(
      id,
      { $push: { activityTimeline: activity } },
      { new: true, runValidators: true }
    );
  }
}
