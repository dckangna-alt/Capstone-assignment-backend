const passport = require('passport');
const { Strategy: GitHubStrategy } = require('passport-github2');
const User = require('../models/User');

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  passport.use(new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: process.env.GITHUB_CALLBACK_URL,
      scope: ['user:email'],
    },
    async (_a, _r, profile, done) => {
      try {
        let user = await User.findOne({ githubId: profile.id });
        if (!user) {
          const noreply = `${profile.username}@users.noreply.github.com`;
          let email = profile.emails?.[0]?.value || noreply;
          if (await User.exists({ email: email.toLowerCase() })) email = noreply;
          user = await User.create({ name: profile.displayName || profile.username, email, githubId: profile.id });
        }
        done(null, user);
      } catch (e) { done(e); }
    }
  ));
} else {
  console.log('GitHub login is off (set GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET to enable)');
}
