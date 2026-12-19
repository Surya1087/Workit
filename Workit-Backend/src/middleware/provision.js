// Only pre-approved development accounts may move to a verified production identity.
module.exports = async function provision(User, profile, env = process.env) {
  const clerkUserId = profile.id;
  const primary = profile.emailAddresses?.find(item => item.id === profile.primaryEmailAddressId);
  if (!clerkUserId || !primary?.emailAddress || primary.verification?.status !== 'verified') return null;
  const email = primary.emailAddress.trim().toLowerCase();
  const legacy = (env.CLERK_LEGACY_IDS || '').split(',').filter(id => /^user_[a-zA-Z0-9]+$/.test(id));
  if (env.CLERK_SECRET_KEY?.startsWith('sk_live_') && legacy.length) {
    const migrated = await User.findOneAndUpdate(
      { email, clerkUserId: { $in: legacy } },
      { $set: { clerkUserId } },
      { new: true }
    );
    if (migrated) return migrated;
  }

  const name = profile.fullName || [profile.firstName, profile.lastName].filter(Boolean).join(' ') ||
    profile.username || 'User';
  try {
    return await User.create({ clerkUserId, email, name });
  } catch (error) {
    if (error.code !== 11000) throw error;
    // Concurrent first requests can race. Never fall back to an email-only lookup.
    return User.findOne({ clerkUserId });
  }
};
