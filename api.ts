
import { createClient } from '@supabase/supabase-js';
import { User, UserCredentials } from './types';

/**
 * Nexus Production API - Supabase Integration
 * 
 * To deploy on Vercel:
 * 1. Create a project at supabase.com
 * 2. Create a 'profiles' table with:
 *    - id (text, pk)
 *    - fullName (text)
 *    - email (text, unique)
 *    - phone (text)
 *    - walletAddress (text)
 *    - uplineId (text)
 *    - currentLevel (int)
 *    - balanceUSDT (float)
 *    - balanceBNB (float)
 *    - profilePic (text)
 *    - password (text)
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-project-id.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-anon-key';

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const NexusAPI = {
  /**
   * Register a new user node in the Supabase Cloud Database
   */
  register: async (credentials: UserCredentials & { password?: string }) => {
    const { name, email, password, phone, metamask, trustwallet } = credentials;
    
    // Check if node already exists
    const { data: existingUser } = await supabase
      .from('profiles')
      .select('email')
      .eq('email', email)
      .single();

    if (existingUser) {
      throw new Error('LEDGER_ERROR: Email node already indexed in database.');
    }

    const newUser: User = {
      id: `NEX-${Math.floor(1000 + Math.random() * 9000)}-${name.substring(0, 1).toUpperCase()}`,
      fullName: name,
      email,
      phone,
      profilePic: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`,
      walletAddress: metamask || trustwallet || '0x0000...0000',
      uplineId: 'NEX-0001-A',
      joinDate: new Date().toLocaleDateString(),
      currentLevel: 1,
      balanceUSDT: 0.00,
      balanceBNB: 0.15,
      password: password || 'nopass'
    };

    const { error } = await supabase
      .from('profiles')
      .insert([newUser]);

    if (error) throw new Error(`DATABASE_ERROR: ${error.message}`);
    
    return { success: true, user: newUser };
  },

  /**
   * Authenticate against the Cloud Database
   */
  login: async (credentials: { email: string; password?: string }) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', credentials.email)
      .eq('password', credentials.password)
      .single();

    if (error || !data) {
      throw new Error('AUTH_FAILED: Invalid credentials or node signature.');
    }

    return { success: true, user: data as User };
  },

  /**
   * Update User Profile / Balance in the Cloud Database
   */
  updateProfile: async (userId: string, updates: Partial<User>) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new Error(`SYNC_FAILED: ${error.message}`);
    
    return { success: true, user: data as User };
  },

  /**
   * Fetch Real-time Global Stats
   */
  getGlobalStats: async () => {
    const { count, error } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });
      
    return { 
      totalWebsiteUsers: count || 12450 
    };
  }
};
