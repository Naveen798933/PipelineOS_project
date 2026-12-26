import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User';
import { WorkspaceInvite } from '../models/WorkspaceInvite';
import { authenticate } from '../middlewares/auth';
import { authLimiter } from '../middlewares/rateLimiter';
import { validateBody } from '../middlewares/validate';
import { LoginSchema, SignupSchema } from '../validators/auth';
import { generateAccessToken } from '../utils/token';
import { env } from '../config/env';
import { AuthService } from '../services/authService';
import { DashboardService } from '../services/dashboardService';
import { logActivity } from '../services/activityService';
import { AppError } from '../middlewares/errorHandler';

const router = Router();
const hash = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const secret = () => crypto.randomBytes(32).toString('hex');
const staffRole = z.enum(['Manager','Sales Executive','Viewer']);
const cookie = { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/api/admin', maxAge: 7*24*60*60*1000 };
const profile = (u: any) => ({id: String(u._id), name: u.name, email: u.email, role: u.role});
const send = (res: Response, data: unknown, status=200) => res.status(status).json({success:true,data});
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req:Request,res:Response,next:NextFunction) => {fn(req,res).catch(next);};
router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.get('/setup-status', wrap(async (_req,res)=> send(res,{setupAvailable: Boolean(env.ADMIN_SETUP_EMAIL && env.ADMIN_SETUP_TOKEN && !(await User.exists({role:'Admin'})))})));
router.post('/setup',authLimiter,validateBody(SignupSchema),wrap(async (req,res)=>{
  const {name,email,password,inviteCode}=req.body;
  if (!env.ADMIN_SETUP_EMAIL || email.toLowerCase().trim()!==env.ADMIN_SETUP_EMAIL.toLowerCase() ||
    !env.ADMIN_SETUP_TOKEN || !inviteCode || !crypto.timingSafeEqual(Buffer.from(hash(inviteCode)),Buffer.from(hash(env.ADMIN_SETUP_TOKEN))))
    throw new AppError('Invalid owner invitation',403);
  send(res,await new AuthService().signup(name,email,password,inviteCode),201);
}));
router.post('/login',authLimiter,validateBody(LoginSchema),wrap(async(req,res)=>{
  const u=await User.findOne({email:req.body.email.toLowerCase().trim()});
  if (!u || !(await bcrypt.compare(req.body.password,u.passwordHash)) || u.role!=='Admin')
    throw new AppError('Invalid administrator credentials',401);
  const refresh=secret();
  await User.updateOne({_id:u._id,role:'Admin'},{$set:{adminRefreshTokenHash:hash(refresh),adminRefreshExpires:new Date(Date.now()+cookie.maxAge),lastLogin:new Date()}});
  await logActivity(String(u._id),'LOGIN','User',String(u._id),'Administrator signed in');
  // Opaque refresh secret, isolated from the employee CRM session.
  res.cookie('adminRefresh', String(u._id)+'.'+refresh,cookie);
  send(res,{user:profile(u),accessToken:generateAccessToken({id:String(u._id),role:'Admin',portal:'admin'})});
}));
router.post('/refresh',wrap(async(req,res)=>{
  const raw=req.cookies.adminRefresh;
  if(typeof raw!=='string'||!/^([a-f0-9]{24})\.([a-f0-9]{64})$/.test(raw)) throw new AppError('Admin session missing',401);
  const [id,old]=raw.split('.');
  const next=secret();
  const u=await User.findOneAndUpdate({_id:id,role:'Admin',adminRefreshTokenHash:hash(old),adminRefreshExpires:{$gt:new Date()}},{$set:{adminRefreshTokenHash:hash(next),adminRefreshExpires:new Date(Date.now()+cookie.maxAge)}},{new:true});
  if(!u){res.clearCookie('adminRefresh',{...cookie,maxAge:0});throw new AppError('Admin session expired',401);}
  res.cookie('adminRefresh',id+'.'+next,cookie);
  send(res,{user:profile(u),accessToken:generateAccessToken({id,role:'Admin',portal:'admin'})});
}));
router.use(authenticate, (req,res,next)=>{
  if(req.user?.role!=='Admin'||req.user.portal!=='admin') return res.status(403).json({success:false,message:'Administrator session required'});
  next();
});
router.post('/logout',wrap(async(req,res)=>{
  await User.updateOne({_id:req.user!.id},{$unset:{adminRefreshTokenHash:1,adminRefreshExpires:1}});
  res.clearCookie('adminRefresh',{...cookie,maxAge:0});
  send(res,{loggedOut:true});
}));
router.get('/overview',wrap(async(req,res)=>{
  const [stats,users,invites]=await Promise.all([new DashboardService().getStats(req.user!),User.countDocuments({}),WorkspaceInvite.countDocuments({expiresAt:{$gt:new Date()}})]);
  send(res,{...stats,users,invites});
}));
router.get('/team',wrap(async(_req,res)=>{
  const users=await User.find({}).select('name email role isVerified lastLogin createdAt').sort({createdAt:-1}).lean();
  const invites=await WorkspaceInvite.find({expiresAt:{$gt:new Date()}}).select('email role expiresAt').sort({expiresAt:1}).lean();
  send(res,{users,invites});
}));
router.post('/invites',validateBody(z.object({email:z.string().email().max(254),role:staffRole})),wrap(async(req,res)=>{
  const email=req.body.email.toLowerCase().trim();
  if(email===env.ADMIN_SETUP_EMAIL?.toLowerCase() || await User.exists({email})) throw new AppError('Account already exists or is reserved',409);
  const token=secret(),expiresAt=new Date(Date.now()+24*60*60*1000);
  await WorkspaceInvite.findOneAndUpdate({email},{$set:{role:req.body.role,tokenHash:hash(token),expiresAt}},{upsert:true,runValidators:true});
  await logActivity(req.user!.id,'UPDATE','User',req.user!.id,'Created staff invitation');
  send(res,{email,role:req.body.role,expiresAt,code:token},201);
}));
router.delete('/invites/:id',wrap(async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid invitation',400);
  await WorkspaceInvite.deleteOne({_id:req.params.id});
  await logActivity(req.user!.id,'UPDATE','User',req.user!.id,'Revoked staff invitation');
  send(res,{revoked:true});
}));
router.patch('/team/:id/role',validateBody(z.object({role:staffRole})),wrap(async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id))throw new AppError('Invalid user',400);
  const u=await User.findOneAndUpdate({_id:req.params.id,role:{$ne:'Admin'}},{$set:{role:req.body.role},$unset:{refreshTokenHash:1,adminRefreshTokenHash:1,adminRefreshExpires:1}},{new:true,runValidators:true});
  if(!u)throw new AppError('Owner role cannot be changed or user not found',403);
  await logActivity(req.user!.id,'UPDATE','User',String(u._id),'Updated staff role to '+u.role);
  send(res,profile(u));
}));
export default router;
