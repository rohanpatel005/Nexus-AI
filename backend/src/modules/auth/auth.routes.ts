import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import {
  forgotPasswordHandler,
  forgotPasswordSchema,
  loginHandler,
  loginSchema,
  logoutHandler,
  meHandler,
  refreshHandler,
  signupHandler,
  signupSchema,
} from './auth.controller';

const router = Router();

router.post('/signup', validateBody(signupSchema), signupHandler);
router.post('/login', validateBody(loginSchema), loginHandler);
router.post('/logout', logoutHandler);
router.post('/refresh', refreshHandler);
router.post('/forgot-password', validateBody(forgotPasswordSchema), forgotPasswordHandler);
router.get('/me', requireAuth, meHandler);

export default router;
