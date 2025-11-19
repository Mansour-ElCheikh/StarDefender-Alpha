import { User } from './types';

export const formatUser = (u: User) => `${u.username} (${u.role || 'guest'})`;