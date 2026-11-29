import express from 'express';
import { siteAdmin } from '../config/siteAdmin.js';
import { publicAccount, requireAccountAccess, requireTrustedOrigin } from '../middleware/accountAccess.js';
import { deleteUserAccount, listAccounts, updateUserAccess } from '../services/accountStore.js';

const router = express.Router();
router.use(requireTrustedOrigin, requireAccountAccess('admin'), express.json({ limit: '2kb' }));

router.get('/accounts', async (req, res, next) => {
  try {
    const accounts = await listAccounts();
    res.json({ accounts: [siteAdmin, ...accounts].map(publicAccount) });
  } catch (error) {
    next(error);
  }
});

router.patch('/accounts/:id/access', async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (status !== 'active' && status !== 'suspended') {
      return res.status(400).json({ message: 'Choose active or suspended access.' });
    }
    const account = await updateUserAccess(req.params.id, status);
    if (!account) return res.status(404).json({ message: 'User account not found.' });
    res.json({ account: publicAccount(account) });
  } catch (error) {
    next(error);
  }
});

router.delete('/accounts/:id', async (req, res, next) => {
  try {
    if (!await deleteUserAccount(req.params.id)) {
      return res.status(404).json({ message: 'User account not found.' });
    }
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

router.use((error, req, res, next) => {
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ message: 'Invalid account access request.' });
  }
  console.error('Admin account request failed:', error.code || error.name);
  res.status(500).json({ message: 'Account management is temporarily unavailable.' });
});

export default router;
