import express from 'express';
import crypto from 'crypto';
import {
  MoodTag,
  PlaceCategory,
  PublicUser,
  SavedItinerary,
  UserAccount,
  UserPreferences,
} from '../../shared/types';
import { getPlaceById, getStore, saveStore } from '../store';
import { isEmailDeliveryConfigured, sendTransactionalEmail } from '../services/emailService';

export function toPublicUser(user: UserAccount): PublicUser {
  const {
    passwordHash: _ph,
    passwordSalt: _ps,
    verificationCode: _vc,
    resetTokenHash: _rt,
    resetExpiresAt: _re,
    ...pub
  } = user;
  return pub;
}

export function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function getAuthenticatedUser(req: express.Request): UserAccount | null {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  const store = getStore();
  const session = store.sessions?.[token];
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    delete store.sessions[token];
    saveStore(store);
    return null;
  }
  return store.users?.[session.userId] || null;
}

function validateEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, and at least one number.';
  }
  return null;
}

function createSessionForUser(userId: string): string {
  const store = getStore();
  const token = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  store.sessions[token] = {
    token,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 1000 * 60 * 60 * 24 * 14).toISOString(),
  };
  saveStore(store);
  return token;
}

export function registerAuthRoutes(
  app: express.Express,
  authLimiter: express.RequestHandler
): void {
  // Public auth capability discovery (never expose secrets)
  app.get('/api/auth/config', (_req, res) => {
    const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;
    res.json({
      googleOAuthEnabled: Boolean(googleClientId),
      googleClientId,
      emailDeliveryConfigured: isEmailDeliveryConfigured(),
    });
  });

  app.post('/api/auth/signup', authLimiter, async (req, res) => {
    const store = getStore();
    const {
      name,
      email,
      password,
      confirmPassword,
      homeCity,
      favoriteMood,
    } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
      homeCity?: string;
      favoriteMood?: MoodTag | 'any';
    };

    const cleanName = (name || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!validateEmailFormat(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      res.status(400).json({ error: 'Password and confirm password do not match.' });
      return;
    }
    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }

    const exists = Object.values(store.users).some(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      res.status(409).json({ error: 'An account with this email already exists. Try signing in!' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const cleanCity = (homeCity || 'jaipur').trim();
    const cleanMood = favoriteMood || 'any';
    const verificationCode = String(crypto.randomInt(100000, 999999));

    const user: UserAccount = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      name: cleanName.slice(0, 60),
      email: cleanEmail,
      passwordHash: hashPassword(password, salt),
      passwordSalt: salt,
      emailVerified: false,
      verificationCode,
      homeCity: cleanCity,
      favoriteMood: cleanMood,
      preferences: {
        homeCity: cleanCity,
        preferredDistanceKm: 15,
        budgetPreference: 'any',
        favoriteActivities: ['cafe', 'hidden-spot', 'viewpoint'],
        preferredEnvironments: 'mixed',
        favoriteMood: cleanMood,
        travelStyle: 'besties',
      },
      savedPlaceIds: [],
      recentlyViewedIds: [],
      searchHistory: [],
      createdAt: new Date().toISOString(),
    };

    store.users[user.id] = user;
    const token = createSessionForUser(user.id);

    const emailConfigured = isEmailDeliveryConfigured();
    let emailSent = false;
    if (emailConfigured) {
      const delivery = await sendTransactionalEmail({
        to: user.email,
        subject: 'Verify your WhereTo account',
        text: `Welcome to WhereTo, ${user.name}! Your 6-digit verification code is: ${verificationCode}`,
        html: `<p>Welcome to <strong>WhereTo</strong>, ${user.name}!</p><p>Your 6-digit verification code is:</p><h2 style="letter-spacing:4px">${verificationCode}</h2>`,
      });
      emailSent = delivery.sent;
      if (!delivery.sent) {
        console.warn('[EmailService] Verification email failed:', delivery.error);
      }
    }

    res.json({
      token,
      user: toPublicUser(user),
      verificationRequired: true,
      emailSent,
      verificationPreviewCode: emailSent ? undefined : verificationCode,
    });
  });

  app.post('/api/auth/verify-email', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in first to verify your email.' });
      return;
    }
    const { code } = req.body as { code?: string };
    if (!code || code.trim() !== user.verificationCode) {
      res.status(400).json({ error: 'Invalid verification code.' });
      return;
    }
    const store = getStore();
    user.emailVerified = true;
    user.verificationCode = undefined;
    saveStore(store);
    res.json({ verified: true, user: toPublicUser(user) });
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const store = getStore();
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = Object.values(store.users || {}).find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const attempt = Buffer.from(hashPassword(password, user.passwordSalt), 'hex');
    const expected = Buffer.from(user.passwordHash, 'hex');
    if (attempt.length !== expected.length || !crypto.timingSafeEqual(attempt, expected)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = createSessionForUser(user.id);
    res.json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
    const store = getStore();
    const { email } = req.body as { email?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!validateEmailFormat(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const user = Object.values(store.users).find((u) => u.email.toLowerCase() === cleanEmail);
    const emailConfigured = isEmailDeliveryConfigured();
    if (!user) {
      // Do not leak email enumeration while keeping response honest
      res.json({
        ok: true,
        emailSent: emailConfigured,
        message: 'If an account matches that email, reset instructions are ready.',
      });
      return;
    }

    const rawToken = crypto.randomBytes(16).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    saveStore(store);

    let emailSent = false;
    if (emailConfigured) {
      const delivery = await sendTransactionalEmail({
        to: user.email,
        subject: 'Reset your WhereTo password',
        text: `Use this single-use token within 15 minutes to reset your WhereTo password: ${rawToken}`,
        html: `<p>Use this single-use token within <strong>15 minutes</strong> to reset your WhereTo password:</p><p><code>${rawToken}</code></p>`,
      });
      emailSent = delivery.sent;
      if (!delivery.sent) {
        console.warn('[EmailService] Password reset email failed:', delivery.error);
      }
    }

    res.json({
      ok: true,
      emailSent,
      message: emailSent
        ? 'Password reset token dispatched to your inbox.'
        : 'Email delivery not configured (or failed) — use the single-use reset token below (valid 15 mins).',
      resetTokenPreview: emailSent ? undefined : rawToken,
    });
  });

  app.post('/api/auth/reset-password', authLimiter, (req, res) => {
    const store = getStore();
    const { token, newPassword, confirmPassword } = req.body as {
      token?: string;
      newPassword?: string;
      confirmPassword?: string;
    };
    if (!token?.trim() || !newPassword) {
      res.status(400).json({ error: 'Reset token and new password are required.' });
      return;
    }
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }

    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const user = Object.values(store.users).find(
      (u) =>
        u.resetTokenHash === tokenHash &&
        u.resetExpiresAt &&
        new Date(u.resetExpiresAt).getTime() > Date.now()
    );

    if (!user) {
      res.status(400).json({ error: 'Invalid or expired reset token.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    user.passwordSalt = salt;
    user.passwordHash = hashPassword(newPassword, salt);
    user.resetTokenHash = undefined;
    user.resetExpiresAt = undefined;
    saveStore(store);

    res.json({ ok: true, message: 'Password updated cleanly. You can sign in now.' });
  });

  // Real Google OAuth verification (requires GOOGLE_CLIENT_ID env var — never simulated)
  app.post('/api/auth/google', authLimiter, async (req, res) => {
    const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!googleClientId) {
      res.status(503).json({
        error: 'Google OAuth is not configured on this server (missing GOOGLE_CLIENT_ID).',
      });
      return;
    }

    const { idToken } = req.body as { idToken?: string };
    if (!idToken?.trim()) {
      res.status(400).json({ error: 'Google idToken is required.' });
      return;
    }

    try {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken.trim())}`
      );
      if (!verifyRes.ok) {
        res.status(401).json({ error: 'Google token verification failed.' });
        return;
      }
      const payload = (await verifyRes.json()) as {
        aud?: string;
        sub?: string;
        email?: string;
        email_verified?: string;
        name?: string;
        picture?: string;
      };
      if (payload.aud !== googleClientId || !payload.email || !payload.sub) {
        res.status(401).json({ error: 'Google token audience mismatch or missing identity.' });
        return;
      }

      const store = getStore();
      const email = payload.email.toLowerCase();
      let user = Object.values(store.users).find(
        (u) => u.googleSub === payload.sub || u.email.toLowerCase() === email
      );

      if (!user) {
        user = {
          id: `usr-${crypto.randomBytes(6).toString('hex')}`,
          name: (payload.name || email.split('@')[0]).slice(0, 60),
          email,
          passwordHash: '',
          passwordSalt: '',
          emailVerified: payload.email_verified === 'true',
          googleSub: payload.sub,
          avatarUrl: payload.picture,
          homeCity: 'jaipur',
          favoriteMood: 'any',
          preferences: {
            homeCity: 'jaipur',
            preferredDistanceKm: 15,
            budgetPreference: 'any',
            favoriteActivities: ['cafe', 'hidden-spot', 'viewpoint'],
            preferredEnvironments: 'mixed',
            favoriteMood: 'any',
            travelStyle: 'besties',
          },
          savedPlaceIds: [],
          recentlyViewedIds: [],
          searchHistory: [],
          createdAt: new Date().toISOString(),
        };
        store.users[user.id] = user;
      } else {
        user.googleSub = payload.sub;
        if (!user.avatarUrl && payload.picture) user.avatarUrl = payload.picture;
        if (payload.email_verified === 'true') user.emailVerified = true;
      }

      const token = createSessionForUser(user.id);
      res.json({ token, user: toPublicUser(user) });
    } catch {
      res.status(502).json({ error: 'Could not reach Google OAuth verification endpoint.' });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.patch('/api/auth/profile', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to update profile.' });
      return;
    }
    const {
      name,
      avatarUrl,
      preferences,
    } = req.body as {
      name?: string;
      avatarUrl?: string;
      preferences?: Partial<UserPreferences>;
    };

    const store = getStore();
    if (name?.trim()) {
      user.name = name.trim().slice(0, 60);
    }
    if (avatarUrl !== undefined) {
      const cleanAvatar = avatarUrl.trim();
      if (!cleanAvatar || cleanAvatar.startsWith('http') || cleanAvatar.startsWith('data:image/')) {
        user.avatarUrl = cleanAvatar || undefined;
      }
    }
    if (preferences) {
      const validCats: PlaceCategory[] = ['cafe', 'rooftop', 'gallery', 'hidden-spot', 'eatery', 'bookstore', 'viewpoint', 'nightlife'];
      user.preferences = {
        ...user.preferences,
        homeCity: preferences.homeCity ?? user.preferences.homeCity,
        preferredDistanceKm:
          typeof preferences.preferredDistanceKm === 'number'
            ? Math.max(1, Math.min(200, preferences.preferredDistanceKm))
            : user.preferences.preferredDistanceKm,
        budgetPreference: preferences.budgetPreference ?? user.preferences.budgetPreference,
        favoriteActivities: Array.isArray(preferences.favoriteActivities)
          ? preferences.favoriteActivities.filter((c) => validCats.includes(c))
          : user.preferences.favoriteActivities,
        preferredEnvironments: preferences.preferredEnvironments ?? user.preferences.preferredEnvironments,
        favoriteMood: preferences.favoriteMood ?? user.preferences.favoriteMood,
        travelStyle: preferences.travelStyle ?? user.preferences.travelStyle,
      };
      user.homeCity = user.preferences.homeCity;
      user.favoriteMood = user.preferences.favoriteMood;
    }
    saveStore(store);
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const store = getStore();
      if (store.sessions?.[token]) {
        delete store.sessions[token];
        saveStore(store);
      }
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/save-place', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to save places.' });
      return;
    }
    const { placeId } = req.body as { placeId?: string };
    if (!placeId) {
      res.status(400).json({ error: 'placeId is required.' });
      return;
    }

    const store = getStore();
    const exists = user.savedPlaceIds.includes(placeId);
    user.savedPlaceIds = exists
      ? user.savedPlaceIds.filter((id) => id !== placeId)
      : [placeId, ...user.savedPlaceIds];
    saveStore(store);

    res.json({ saved: !exists, user: toPublicUser(user) });
  });

  app.post('/api/auth/recently-viewed', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in required.' });
      return;
    }
    const { placeId } = req.body as { placeId?: string };
    if (!placeId || !getPlaceById(placeId)) {
      res.status(400).json({ error: 'Valid placeId required.' });
      return;
    }
    const store = getStore();
    user.recentlyViewedIds = [
      placeId,
      ...user.recentlyViewedIds.filter((id) => id !== placeId),
    ].slice(0, 20);
    saveStore(store);
    res.json({ recentlyViewedIds: user.recentlyViewedIds });
  });

  app.post('/api/auth/itineraries', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in to save itineraries to your dashboard.' });
      return;
    }
    const { outing } = req.body as { outing?: SavedItinerary };
    if (!outing || !Array.isArray(outing.stops) || outing.stops.length === 0) {
      res.status(400).json({ error: 'Valid itinerary with stops is required.' });
      return;
    }
    const store = getStore();
    const entry: SavedItinerary = {
      ...outing,
      id: outing.id || `itin-${Date.now().toString(36)}`,
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    store.savedItineraries[user.id] = [
      entry,
      ...(store.savedItineraries[user.id] || []),
    ].slice(0, 25);
    saveStore(store);
    res.json({ itinerary: entry });
  });

  app.delete('/api/auth/itineraries/:id', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    const store = getStore();
    store.savedItineraries[user.id] = (store.savedItineraries[user.id] || []).filter(
      (i) => i.id !== req.params.id
    );
    saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/auth/dashboard', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in required.' });
      return;
    }
    const store = getStore();
    const savedPlaces = user.savedPlaceIds
      .map((id) => getPlaceById(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const recentlyViewed = user.recentlyViewedIds
      .map((id) => getPlaceById(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const itineraries = store.savedItineraries[user.id] || [];
    const memories = store.memories[user.id] || [];

    res.json({
      user: toPublicUser(user),
      savedPlaces,
      recentlyViewed,
      itineraries,
      memories,
    });
  });
}
