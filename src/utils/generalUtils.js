exports.requireEnv = (env_name) => {
  const value = process.env[env_name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
};
