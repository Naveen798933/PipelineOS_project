import { Types } from 'mongoose';
import { Lead } from '../models/Lead';
import { Customer } from '../models/Customer';
import { Deal } from '../models/Deal';
import { Task } from '../models/Task';
import { Meeting } from '../models/Meeting';
import { User } from '../models/User';
import { ITokenPayload } from '../utils/token';

export class SearchService {
  async globalSearch(user: ITokenPayload, queryText: string) {
    if (!queryText) {
      return { leads: [], customers: [], deals: [], tasks: [], meetings: [], users: [] };
    }

    const isSalesExec = user.role === 'Sales Executive';
    const userIdObj = new Types.ObjectId(user.id);

    // Scopes
    const leadFilter: any = { $text: { $search: queryText } };
    const customerFilter: any = { $text: { $search: queryText } };
    const dealFilter: any = { $text: { $search: queryText } };
    const taskFilter: any = { $text: { $search: queryText } };
    const meetingFilter: any = { $text: { $search: queryText } };
    const userFilter: any = { $text: { $search: queryText } };

    if (isSalesExec) {
      leadFilter.assignedTo = userIdObj;
      customerFilter.assignedTo = userIdObj;
      dealFilter.assignedTo = userIdObj;
      taskFilter.assignedTo = userIdObj;
      meetingFilter.participants = { $in: [userIdObj] };
      // Sales executive searching users can only see user name & emails to assign things
    }

    // Run searches in parallel
    const [leads, customers, deals, tasks, meetings, users] = await Promise.all([
      Lead.find(leadFilter).limit(10).select('name company status priority'),
      Customer.find(customerFilter).limit(10).select('company contacts industry'),
      Deal.find(dealFilter).limit(10).select('title stage value'),
      Task.find(taskFilter).limit(10).select('title dueDate status priority'),
      Meeting.find(meetingFilter).limit(10).select('title datetime status'),
      User.find(userFilter).limit(10).select('name email role'),
    ]);

    return {
      leads,
      customers,
      deals,
      tasks,
      meetings,
      users,
    };
  }
}
