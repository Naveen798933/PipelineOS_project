import { Router } from 'express';
import {
  signup,
  login,
  logout,
  refresh,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getMe,
} from '../controllers/authController';
import { validateBody } from '../middlewares/validate';
import {
  SignupSchema,
  LoginSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from '../validators/auth';
import { authenticate } from '../middlewares/auth';

const router = Router();

router.post('/signup', validateBody(SignupSchema), signup);
router.post('/login', validateBody(LoginSchema), login);
router.post('/logout', authenticate, logout);
router.post('/refresh', refresh);
router.get('/verify', verifyEmail);
router.post('/forgot-password', validateBody(ForgotPasswordSchema), forgotPassword);
router.post('/reset-password', validateBody(ResetPasswordSchema), resetPassword);
router.get('/me', authenticate, getMe);

export default router;
