import 'dotenv/config';
import { siteAdmin } from '../config/siteAdmin.js';
import { createAdminPassword } from '../services/accountStore.js';

const passwordPath = await createAdminPassword();
console.log(`Admin email: ${siteAdmin.email}`);
console.log(passwordPath ? `Admin password file: ${passwordPath}` : 'Admin password is set through ADMIN_PASSWORD.');
