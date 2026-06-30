import { Types } from 'mongoose';
import { Lead } from '../models/Lead';
import { Customer } from '../models/Customer';
import { Deal } from '../models/Deal';
import { Task } from '../models/Task';
import { Meeting } from '../models/Meeting';
import { Activity } from '../models/Activity';
import { ITokenPayload } from '../utils/token';

export class DashboardService {
  async getStats(user: ITokenPayload) {
    const isSalesExec = user.role === 'Sales Executive';
    const userIdObj = new Types.ObjectId(user.id);

    // Scopes
    const leadFilter: any = isSalesExec ? { assignedTo: userIdObj } : {};
    const customerFilter: any = isSalesExec ? { assignedTo: userIdObj } : {};
    const dealFilter: any = isSalesExec ? { assignedTo: userIdObj } : {};
    const taskFilter: any = isSalesExec ? { assignedTo: userIdObj, status: 'Pending' } : { status: 'Pending' };
    const meetingFilter: any = isSalesExec
      ? { participants: { $in: [userIdObj] }, datetime: { $gte: new Date() }, status: 'Scheduled' }
      : { datetime: { $gte: new Date() }, status: 'Scheduled' };
    const activityFilter: any = isSalesExec ? { actorId: userIdObj } : {};

    // 1. Total Leads
    const totalLeads = await Lead.countDocuments(leadFilter);

    // 2. Total Customers
    const totalCustomers = await Customer.countDocuments(customerFilter);

    // 3. Deals breakdown
    const dealStats = await Deal.aggregate([
      { $match: dealFilter },
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          totalValue: { $sum: '$value' },
        },
      },
    ]);

    let dealsWon = 0;
    let dealsLost = 0;
    let totalRevenue = 0;
    let weightedPipelineValue = 0;

    const pipelineDistribution = dealStats.map((item: any) => {
      const stage = item._id;
      const value = item.totalValue;
      const count = item.count;

      if (stage === 'Won') {
        dealsWon += count;
        totalRevenue += value;
      } else if (stage === 'Lost') {
        dealsLost += count;
      } else {
        let prob = 0.1;
        if (stage === 'Qualified') prob = 0.3;
        else if (stage === 'Proposal') prob = 0.6;
        else if (stage === 'Negotiation') prob = 0.8;
        weightedPipelineValue += value * prob;
      }

      return { stage, value, count };
    });

    // 4. Lead conversion rate (Qualified Leads / Total Leads)
    let leadConversionRate = 0;
    if (totalLeads > 0) {
      const qualifiedLeads = await Lead.countDocuments({ ...leadFilter, status: 'Qualified' });
      leadConversionRate = parseFloat(((qualifiedLeads / totalLeads) * 100).toFixed(1));
    }

    // 5. Monthly Sales Trend (Won deals over the last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1); // start of month

    const monthlySalesTrend = await Deal.aggregate([
      {
        $match: {
          ...dealFilter,
          stage: 'Won',
          expectedCloseDate: { $gte: twelveMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$expectedCloseDate' },
            month: { $month: '$expectedCloseDate' },
          },
          revenue: { $sum: '$value' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const formattedTrend = monthlySalesTrend.map((item: any) => {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        month: `${months[item._id.month - 1]} ${item._id.year}`,
        revenue: item.revenue,
      };
    });

    // 6. Recent Activity Feed
    const recentActivities = await Activity.find(activityFilter)
      .populate('actorId', 'name email role')
      .sort({ timestamp: -1 })
      .limit(10);

    // 7. Upcoming Meetings
    const upcomingMeetings = await Meeting.find(meetingFilter)
      .populate('participants', 'name email')
      .sort({ datetime: 1 })
      .limit(5);

    // 8. Open Tasks
    const openTasks = await Task.find(taskFilter)
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1 })
      .limit(5);

    return {
      kpis: {
        totalLeads,
        totalCustomers,
        dealsWon,
        dealsLost,
        totalRevenue,
        leadConversionRate,
        weightedPipelineValue,
      },
      monthlySalesTrend: formattedTrend,
      pipelineDistribution,
      upcomingMeetings,
      openTasks,
      recentActivities,
    };
  }
}
