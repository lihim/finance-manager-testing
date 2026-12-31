const baseURL = process.env.PLAYWRIGHT_LOGIN_BASE_URL;
const email = process.env.PLAYWRIGHT_OWNER_EMAIL;
const password = process.env.PLAYWRIGHT_OWNER_PASSWORD;

export const loginTestOptions = baseURL ? { baseURL } : {};
export const ownerCredentials = baseURL && email && password ? { email, password } : undefined;

export const missingLoginParameters = Object.entries({
  PLAYWRIGHT_LOGIN_BASE_URL: baseURL,
  PLAYWRIGHT_OWNER_EMAIL: email,
  PLAYWRIGHT_OWNER_PASSWORD: password,
})
  .filter(([, value]) => !value)
  .map(([name]) => name);
