import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../src/config/env';
import { User } from '../src/models/User';
import { Lead } from '../src/models/Lead';
import { Customer } from '../src/models/Customer';
import { Deal } from '../src/models/Deal';
import { Activity } from '../src/models/Activity';
import { Notification } from '../src/models/Notification';

const INDUSTRIES = ['SaaS', 'Healthcare', 'Finance', 'E-commerce', 'Real Estate', 'Manufacturing'];
const SOURCES = ['Direct', 'Website', 'Referral', 'Partner', 'Cold Call'];
const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Lost'];
const DEAL_STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const PRIORITIES = ['Low', 'Medium', 'High'];

const randElement = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randRange = (min: number, max: number): number => Math.floor(Math.random() * (max - min + 1)) + min;

const runSeed = async () => {
  try {
    console.log('Connecting to MongoDB database...');
    await mongoose.connect(env.MONGODB_URI);
    console.log('Successfully connected.');

    // 1. CLEAR COLLECTIONS
    console.log('Cleaning collections...');
    await Promise.all([
      User.deleteMany({}),
      Lead.deleteMany({}),
      Customer.deleteMany({}),
      Deal.deleteMany({}),
      Activity.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    console.log('Collections cleared.');

    // 2. SEED USERS
    console.log('Generating 50 users...');
    // Pre-calculate hash once to save CPU cycles (since bcrypt is CPU-intensive)
    const defaultPasswordHash = await bcrypt.hash('Password123!', 10);
    const usersData: any[] = [];

    // Core roles
    usersData.push({
      name: 'System Administrator',
      email: 'admin@pipelineos.com',
      passwordHash: defaultPasswordHash,
      role: 'Admin',
      isVerified: true,
      lastLogin: new Date(),
    });

    usersData.push({
      name: 'Sales Manager',
      email: 'manager@pipelineos.com',
      passwordHash: defaultPasswordHash,
      role: 'Manager',
      isVerified: true,
      lastLogin: new Date(),
    });

    usersData.push({
      name: 'Executive Board Member',
      email: 'viewer@pipelineos.com',
      passwordHash: defaultPasswordHash,
      role: 'Viewer',
      isVerified: true,
      lastLogin: new Date(),
    });

    // 47 Sales Executive users
    for (let i = 1; i <= 47; i++) {
      usersData.push({
        name: `Representative ${i}`,
        email: `rep${i}@pipelineos.com`,
        passwordHash: defaultPasswordHash,
        role: 'Sales Executive',
        isVerified: true,
        lastLogin: new Date(Date.now() - randRange(0, 10) * 24 * 60 * 60 * 1000),
      });
    }

    const insertedUsers = await User.insertMany(usersData);
    const execUsers = insertedUsers.filter((u: any) => u.role === 'Sales Executive') as any[];
    console.log(`Seeded ${insertedUsers.length} Users.`);

    // 3. SEED CUSTOMERS
    console.log('Generating 300 customers...');
    const customersData: any[] = [];
    for (let i = 1; i <= 300; i++) {
      const assignedRep = randElement(execUsers);
      const companyName = `Enterprise Co ${i}`;
      
      customersData.push({
        company: companyName,
        industry: randElement(INDUSTRIES),
        address: {
          street: `${randRange(10, 999)} Commerce Parkway`,
          city: randElement(['San Francisco', 'New York', 'Austin', 'Chicago', 'Boston']),
          state: randElement(['CA', 'NY', 'TX', 'IL', 'MA']),
          zip: `${randRange(10000, 99999)}`,
          country: 'USA',
        },
        assignedTo: assignedRep._id,
        contacts: [
          {
            name: `Contact person ${i}.A`,
            email: `contact${i}a@enterprise${i}.com`,
            phone: `+1-555-${randRange(100, 999)}-${randRange(1000, 9999)}`,
            role: randElement(['CTO', 'Product Manager', 'Procurement Director', 'VPE']),
          },
          {
            name: `Contact person ${i}.B`,
            email: `contact${i}b@enterprise${i}.com`,
            phone: `+1-555-${randRange(100, 999)}-${randRange(1000, 9999)}`,
            role: randElement(['CEO', 'Sales VP', 'Legal Counsel']),
          },
        ],
        activityTimeline: [
          {
            action: 'Customer Account Created',
            timestamp: new Date(Date.now() - randRange(30, 90) * 24 * 60 * 60 * 1000),
            actorName: 'System Administrator',
          },
        ],
      });
    }
    const insertedCustomers = (await Customer.insertMany(customersData)) as any[];
    console.log(`Seeded ${insertedCustomers.length} Customers.`);

    // 4. SEED LEADS
    console.log('Generating 500 leads...');
    const leadsData: any[] = [];
    for (let i = 1; i <= 500; i++) {
      const assignedRep = randElement(execUsers);
      const leadName = `Lead Contact ${i}`;
      const leadStatus = randElement(LEAD_STATUSES);

      leadsData.push({
        name: leadName,
        company: `Prospect Inc ${i}`,
        source: randElement(SOURCES),
        status: leadStatus,
        priority: randElement(PRIORITIES),
        assignedTo: assignedRep._id,
        tags: [`Segment-${randElement(['MidMarket', 'Enterprise', 'SMB'])}`, 'ColdProspect'],
        notes: [
          {
            body: `Initial conversation about their migration process for prospect ${i}.`,
            createdBy: assignedRep._id,
            createdAt: new Date(Date.now() - randRange(1, 20) * 24 * 60 * 60 * 1000),
          },
        ],
        attachments: [],
      });
    }
    const insertedLeads = (await Lead.insertMany(leadsData)) as any[];
    console.log(`Seeded ${insertedLeads.length} Leads.`);

    // 5. SEED DEALS
    console.log('Generating 200 deals...');
    const dealsData: any[] = [];
    // Distribute close dates: some in the past (to build Monthly Sales revenue chart), some in the future
    for (let i = 1; i <= 200; i++) {
      const customer = randElement(insertedCustomers);
      const stage = randElement(DEAL_STAGES);

      let closeDate = new Date();
      if (stage === 'Won' || stage === 'Lost') {
        // Close date in the past to simulate historical sales trend chart
        closeDate.setMonth(closeDate.getMonth() - randRange(0, 11));
        closeDate.setDate(randRange(1, 28));
      } else {
        // Future close date
        closeDate.setDate(closeDate.getDate() + randRange(15, 90));
      }

      dealsData.push({
        title: `Deal Agreement Opportunity ${i}`,
        customer: customer._id,
        stage,
        value: randRange(10, 150) * 1000,
        probability: stage === 'Won' ? 100 : stage === 'Lost' ? 0 : randRange(10, 90),
        expectedCloseDate: closeDate,
        assignedTo: customer.assignedTo,
      });
    }
    const insertedDeals = await Deal.insertMany(dealsData);
    console.log(`Seeded ${insertedDeals.length} Deals.`);

    // 6. SEED ACTIVITIES
    console.log('Generating 1000 activities...');
    const activitiesData: any[] = [];
    const allRepIds = execUsers.map((u: any) => u._id);
    
    // Mix items for logs
    for (let i = 1; i <= 1000; i++) {
      const actorId = randElement(allRepIds);
      const lead = randElement(insertedLeads);
      
      activitiesData.push({
        actorId,
        action: randElement(['CREATE', 'UPDATE', 'STAGE_CHANGE', 'NOTE_ADD']),
        entityType: 'Lead',
        entityId: lead._id,
        details: `Updated attributes on Lead prospect: ${lead.company}`,
        timestamp: new Date(Date.now() - randRange(1, 60) * 24 * 60 * 60 * 1000),
      });
    }
    const insertedActivities = await Activity.insertMany(activitiesData);
    console.log(`Seeded ${insertedActivities.length} Activities.`);

    console.log('Database seeding successfully finished!');
    process.exit(0);
  } catch (error) {
    console.error('Fatal error during database seeding execution:', error);
    process.exit(1);
  }
};

runSeed();
