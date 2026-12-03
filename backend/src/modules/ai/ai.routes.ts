import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import {
  listModelsHandler,
  listProvidersHandler,
  selectModelHandler,
  selectModelSchema,
  testProviderHandler,
  testProviderSchema,
} from './ai.controller';

const router = Router();
router.use(requireAuth);

router.get('/providers', listProvidersHandler);
router.get('/models', listModelsHandler);
router.post('/test-provider', validateBody(testProviderSchema), testProviderHandler);
router.post('/select-model', validateBody(selectModelSchema), selectModelHandler);

export default router;
