import { Lead } from '../models/Lead';
import { Customer } from '../models/Customer';
import { Deal } from '../models/Deal';
import { User } from '../models/User';
import { AppError } from '../middlewares/errorHandler';
import { ITokenPayload } from '../utils/token';
import { Types } from 'mongoose';

export class ReportService {
  async getSalesAnalytics(user: ITokenPayload) {
    const isSalesExec = user.role === 'Sales Executive';
    const userIdObj = new Types.ObjectId(user.id);
    const dealFilter = isSalesExec ? { assignedTo: userIdObj } : {};
    const leadFilter = isSalesExec ? { assignedTo: userIdObj } : {};

    // 1. Sales by Representative
    const salesByRep = await Deal.aggregate([
      { $match: { ...dealFilter, stage: 'Won' } },
      {
        $group: {
          _id: '$assignedTo',
          totalSales: { $sum: '$value' },
          dealsCount: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'repDetails',
        },
      },
      { $unwind: { path: '$repDetails', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          repName: { $ifNull: ['$repDetails.name', 'Unassigned'] },
          totalSales: 1,
          dealsCount: 1,
        },
      },
      { $sort: { totalSales: -1 } },
    ]);

    // 2. Lead Source Distribution
    const leadsBySource = await Lead.aggregate([
      { $match: leadFilter },
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
        },
      },
      { $project: { source: '$_id', count: 1, _id: 0 } },
    ]);

    // 3. Stage Conversions
    const stageConversions = await Deal.aggregate([
      { $match: dealFilter },
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          totalValue: { $sum: '$value' },
        },
      },
    ]);

    return {
      salesByRep,
      leadsBySource,
      stageConversions,
    };
  }

  async getExportData(user: ITokenPayload, type: 'leads' | 'customers' | 'deals') {
    const isSalesExec = user.role === 'Sales Executive';
    const userIdObj = new Types.ObjectId(user.id);
    const filter: any = isSalesExec ? { assignedTo: userIdObj } : {};

    if (type === 'leads') {
      const leads = await Lead.find(filter).populate('assignedTo', 'name email');
      return leads.map((l: any) => ({
        Name: l.name,
        Company: l.company,
        Source: l.source,
        Status: l.status,
        Priority: l.priority,
        AssignedTo: l.assignedTo ? (l.assignedTo as any).name : 'Unassigned',
        Tags: l.tags.join('; '),
        NotesCount: l.notes.length,
        CreatedAt: l.createdAt.toISOString(),
      }));
    } else if (type === 'customers') {
      const customers = await Customer.find(filter).populate('assignedTo', 'name email');
      return customers.map((c: any) => ({
        Company: c.company,
        Industry: c.industry || 'N/A',
        Contacts: c.contacts.map((contact: any) => `${contact.name} (${contact.email})`).join('; '),
        Address: `${c.address?.street || ''}, ${c.address?.city || ''}, ${c.address?.country || ''}`,
        AssignedTo: c.assignedTo ? (c.assignedTo as any).name : 'Unassigned',
        TimelineCount: c.activityTimeline.length,
        CreatedAt: c.createdAt.toISOString(),
      }));
    } else if (type === 'deals') {
      const deals = await Deal.find(filter)
        .populate('customer', 'company')
        .populate('assignedTo', 'name email');
      return deals.map((d: any) => ({
        Title: d.title,
        Customer: d.customer ? (d.customer as any).company : 'N/A',
        Stage: d.stage,
        Value: d.value,
        Probability: `${d.probability}%`,
        ExpectedCloseDate: d.expectedCloseDate.toISOString().split('T')[0],
        AssignedTo: d.assignedTo ? (d.assignedTo as any).name : 'Unassigned',
        CreatedAt: d.createdAt.toISOString(),
      }));
    } else {
      throw new AppError('Invalid export type', 400);
    }
  }

  convertToCSV(data: any[]): string {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map((header) => {
        const escaped = ('' + (row[header] || '')).replace(/"/g, '\\"');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }
}
