const { createClient } = require('@supabase/supabase-js');

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attemptsByIp = new Map();
let supabaseAuthClient;

function isRateLimited(ip) {
  const cutoff = Date.now() - WINDOW_MS;
  const recentAttempts = (attemptsByIp.get(ip) || []).filter((time) => time > cutoff);
  if (recentAttempts.length >= MAX_ATTEMPTS) {
    attemptsByIp.set(ip, recentAttempts);
    return true;
  }

  recentAttempts.push(Date.now());
  attemptsByIp.set(ip, recentAttempts);
  return false;
}

function getSupabaseAuthClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  if (!supabaseAuthClient) {
    supabaseAuthClient = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return supabaseAuthClient;
}

async function login(req, res) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (isRateLimited(ip)) {
    return res.status(429).json({ message: 'Too many sign-in attempts. Please wait and try again.' });
  }

  const { email, password } = req.body || {};
  if (
    typeof email !== 'string'
    || !email.trim()
    || email.length > 320
    || !email.includes('@')
    || typeof password !== 'string'
    || !password
    || password.length > 4096
  ) {
    return res.status(400).json({ message: 'Enter a valid email address and password.' });
  }

  const client = getSupabaseAuthClient();
  if (!client) {
    return res.status(503).json({ message: 'Sign-in is temporarily unavailable.' });
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    return res.json({
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });
  } catch (error) {
    console.error(`Sign-in provider request failed: ${error.message}`);
    return res.status(502).json({ message: 'Unable to sign in right now. Please try again.' });
  }
}

module.exports = { login };
